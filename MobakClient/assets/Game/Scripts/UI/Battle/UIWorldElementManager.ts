
import { _decorator, Component, Node, instantiate, Vec3 } from 'cc';
import { UIWorldElement } from './UIWorldElement';
import { UIHpBar } from './UIHpBar';
import proto from '../../../Proto/proto.js';
import { Creature } from './Enities/Creature';
import { DataManager } from '../../Managers/DataManager';
import { PopupType } from './enums/PopupType';
import { UIPopupText } from './UIPopupText';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { PoolManager } from '../../Managers/PoolManager';
import { UIDrops } from './UI/Drop/UIDrops';
import { HashMap } from '../../../../Scripts/Utils/HashMap';
import { VisibilityLODOpt } from './Utils/VisibilityLODOpt';
import { BattleManager } from './Managers/BattleManager';
const { ccclass, property } = _decorator;

/**
 * 世界元素管理器
 */
@ccclass('UIWorldElementManager')
export class UIWorldElementManager extends Component {

    public static Instance:UIWorldElementManager=null;

    /**
     * [PERF Pkg-K] Master flag for the popup-text pool prewarm.
     *
     * Pkg-J pinpointed the f390 / f391 heavy frame (~148 ms one-shot,
     * the dominant residual hitch after Pkg-I) to a single source:
     * the FIRST call to UIWorldElementManager.ShowPopupText(Damage)
     * during a match. Subsequent calls cost only ~2-3 ms — textbook
     * one-shot warmup signature.
     *
     * Root cause is that PoolManager.preloadCreated() does instantiate
     * 30 popup nodes at scene init (so the pool is populated), but the
     * Label sub-components inside each popup prefab are inactive and
     * never rendered until ShowPopupText activates them. Cocos's Label
     * renderer lazily builds render data + uploads glyph atlas to the
     * GPU on first .active=true + .string=set. Eight Label children
     * times one fat first-render = ~148 ms of work, which Cocos pays
     * synchronously inside InitPopup on the first call.
     *
     * Pkg-K (this) walks every Label child of a single popup once
     * during UIWorldElementManager.start(), so the glyph-atlas /
     * render-data build happens during the scene-load phase where
     * players already expect a brief wait. When false, the cost
     * lands on the first in-match damage event as before (useful
     * for A/B testing or if the prewarm itself ever misbehaves).
     */
    // Runtime-mutable (was `readonly`). Flipped by PerfFlagsPanel.
    // Note: this flag is consulted once in start(); toggling at runtime
    // only affects subsequent battles, not the current one.
    public static PREWARM_POPUP_POOL: boolean = false;

    @property(Node)
    public hpBarNode:Node;
    @property(Node)
    public popupTextNode:Node;
    @property(Node)
    public dropNode:Node;

    public uiWorldElementMap=new HashMap();
    // [PERF Pkg-C] Parallel ordered list of all live world-UI elements.
    // Replaces `for (let id in uiWorldElementMap.data)` in updateRendering
    // — same determinism + perf reasoning as the creatureMap fix:
    //   - for-in on a Map-being-used-as-plain-object has engine-defined
    //     iteration order
    //   - the new-Array allocation on each .values() call was a per-frame
    //     GC contributor
    // Maintained in lockstep with the existing add/remove paths below.
    private orderedElements: Array<UIWorldElement> = [];

    private idx:number = 1;
    private get ID()
    {
        return this.idx++;
    }

    private Clear(){
        this.uiWorldElementMap.clear();
        this.orderedElements.length = 0;
    }


    onLoad () {
        UIWorldElementManager.Instance=this;
        this.Clear();
        
    }

    start(){
        this.preloadCreated();
        if (UIWorldElementManager.PREWARM_POPUP_POOL) {
            this.PrewarmPopupPool();
        }
    }

    /**
     * 预创建对象的对象池
     */
    private preloadCreated(){
        //创建血条对象池
        PoolManager.instance.preloadPool(this.hpBarNode, 20, this.hpBarNode.name);
        //创建弹字对象池
        PoolManager.instance.preloadPool(this.popupTextNode, 30, this.popupTextNode.name);
        //创建掉落对象池
        PoolManager.instance.preloadPool(this.dropNode, 8, this.dropNode.name);
    }

    /**
     * [PERF Pkg-K] Force every Label sub-component of one popup node to
     * render-data-build + glyph-atlas-upload during scene init, so the
     * first in-match damage event doesn't pay this ~148 ms cost.
     *
     * Strategy: pull one popup from the pool, activate each of its
     * eight Label children with a sample string that covers the
     * digits + minus sign + a few common letters, place the popup
     * off-screen so the brief render is invisible, then recycle it
     * via a short setTimeout to let Cocos finish the GPU upload.
     *
     * Deliberately does NOT go through ShowPopupText / InitPopup
     * because that path:
     *   (a) calls RandomUtil.limit2 which would advance the lockstep
     *       seed before the battle starts (determinism risk if seed
     *       isn't yet finalized at start() time),
     *   (b) starts a 1.5s tween that would briefly animate a visible
     *       blip on the screen.
     *
     * Determinism: this is purely render-side warmup. Game logic
     * (RNG, frame counter, creature state) is not touched. Two
     * clients running this independently produce identical game
     * behaviour even if the render timing differs slightly.
     */
    private PrewarmPopupPool(): void {
        if (!this.popupTextNode) {
            console.warn('[Pkg-K] popupTextNode is null; skipping prewarm');
            return;
        }
        const popupNode = PoolManager.instance.getNode(this.popupTextNode, this.node);
        if (!popupNode) {
            console.warn('[Pkg-K] could not pull popup from pool; skipping');
            return;
        }
        const uiPopupText = popupNode.getComponent(UIPopupText);
        if (!uiPopupText) {
            // Defensive: if the popup prefab schema changed, fall back
            // gracefully — recycle the node and bail out.
            popupNode.removeFromParent();
            PoolManager.instance.putNode(popupNode);
            return;
        }

        // The eight Label children we want to force a first render on.
        // Reference list lifted from UIPopupText.ts. If any is missing
        // (prefab variation), we just skip that one.
        const labels = [
            uiPopupText.normalDamageText,
            uiPopupText.critDamageText,
            uiPopupText.healText,
            uiPopupText.effectTipsText,
            uiPopupText.hitText,
            uiPopupText.critHitText,
            uiPopupText.magicDamageText,
            uiPopupText.pureDamageText,
        ];

        // Activate each label with a representative string. The glyph
        // atlas needs slots for digits 0-9 and the minus sign (damage
        // popups), so include all of them. A few letters cover the
        // EffectTips path.
        const PREWARM_STRING = '-1234567890';
        for (let i = 0; i < labels.length; i++) {
            const label = labels[i];
            if (!label || !label.node) continue;
            label.node.active = true;
            label.string = PREWARM_STRING;
        }

        // Park off-screen so the brief render is invisible. setPosition
        // uses world coordinates here — far enough below the UI plane
        // that no camera will see it.
        popupNode.setPosition(0, -10000, 0);
        popupNode.active = true;

        // Recycle after ~100 ms (Cocos needs 1-2 render frames to build
        // render data + upload to GPU). Guard against the scene tearing
        // down during the warmup window — e.g. user backs out of the
        // battle immediately after start().
        const popupNodeRef = popupNode;
        const labelsRef = labels;
        setTimeout(() => {
            if (!popupNodeRef || !popupNodeRef.isValid) return;
            try {
                for (let i = 0; i < labelsRef.length; i++) {
                    const label = labelsRef[i];
                    if (label && label.node && label.node.isValid) {
                        label.node.active = false;
                    }
                }
                popupNodeRef.active = false;
                popupNodeRef.removeFromParent();
                PoolManager.instance.putNode(popupNodeRef);
                console.log('[Pkg-K] popup pool prewarmed and recycled');
            } catch (e) {
                // Worst case is one stranded popup-node — not a leak in
                // any meaningful sense (pool is bounded), just a stuck
                // node off-screen. Log and move on.
                console.warn('[Pkg-K] prewarm recycle threw', e);
            }
        }, 100);
    }

    /**
     * 添加生物血条
     * @param owner 生物节点
     * @param creature  生物对象
     */
    public AddCharacterHpBar(owner:Node, creature:Creature){
        // //console.log('AddCharacterHpBar hpBarNode='+this.hpBarNode);
        //创建血条节点
        let hpBarNode2 = PoolManager.instance.getNode(this.hpBarNode, this.node);
        creature.hpBarNode=hpBarNode2;
        //获取血条节点 UIWorldElement、UIHpBar组件
        let uiWorldElement=hpBarNode2.getComponent(UIWorldElement);
        let uiHpBar=hpBarNode2.getComponent(UIHpBar);
        uiWorldElement.Owner=creature;
        uiWorldElement.height=creature.characterDefine.Height; 
        uiWorldElement.type = 1;
        uiHpBar.Owner=creature;

        uiWorldElement.id = this.ID;
        this.uiWorldElementMap.put(uiWorldElement.id, uiWorldElement);
        this.orderedElements.push(uiWorldElement);

    }

    /**
     * 移除生物血条
     * @param creature  生物对象
     */
    public RemoveCharacterHpBar(creature:Creature){
        if(creature.hpBarNode){
            let uiWorldElement = creature.hpBarNode.getComponent(UIWorldElement);
            this.uiWorldElementMap.remove(uiWorldElement.id);
            this._removeFromOrdered(uiWorldElement);

            // creature.hpBarNode.destroy();
            // creature.hpBarNode=null;
            creature.hpBarNode.removeFromParent();  // 将节点从父亲节点移除
            PoolManager.instance.putNode(creature.hpBarNode);  //回收到对象池
        }
    }

    /** [PERF Pkg-C] Linear scan O(n) — n is at most ~58 (20 HP bars + 30
     *  popup-text + 8 drops), and removes are rare (death / despawn /
     *  popup expiry), so this stays trivially cheap. */
    private _removeFromOrdered(el: UIWorldElement): void {
        const arr = this.orderedElements;
        for (let i = 0; i < arr.length; i++) {
            if (arr[i] === el) { arr.splice(i, 1); return; }
        }
    }


    /**
     * 显示弹字
     * @param type 
     * @param creature 
     * @param damage 
     * @param isCrit 
     * @param costTime
     */
    public ShowPopupText(type:PopupType, creature:Creature, text: string, isCrit:boolean = false, costTime:number=1.5, caster?: Creature, damageType?: string)
    {
        // if (type != PopupType.Damage || !isCrit) {
        //     return;
        // }
        let goPopup = PoolManager.instance.getNode(this.popupTextNode, this.node);

        let uiPopupText = goPopup.getComponent(UIPopupText);
        uiPopupText.InitPopup(type, text, isCrit, creature, costTime, caster, damageType);

        let uiWorldElement=goPopup.getComponent(UIWorldElement);
        uiWorldElement.Owner = creature;
        uiWorldElement.height = uiPopupText.height; 
        uiWorldElement.isExecute = false;
        uiWorldElement.isExecuteOnce=true;
        uiWorldElement.type = 2;

        uiWorldElement.id = this.ID;
        this.uiWorldElementMap.put(uiWorldElement.id, uiWorldElement);
        this.orderedElements.push(uiWorldElement);

    }

    /**
     * 移除弹字
     */
    public RemovePopupText(uiPopupText:UIPopupText){
        if(uiPopupText){
            let uiWorldElement = uiPopupText.node.getComponent(UIWorldElement);
            this.uiWorldElementMap.remove(uiWorldElement.id);
            this._removeFromOrdered(uiWorldElement);

            uiPopupText.node.removeFromParent();  // 将节点从父亲节点移除
            EventManager.Instance.removeAll(uiWorldElement);
            PoolManager.instance.putNode(uiPopupText.node);  //回收到对象池
            // uiPopupText.node.destroy();
        }
    }

    /**
     * 显示掉落
     * @param creature 
     * @param text 
     */
     public ShowDrops(creature:Creature, itemId:number, count:number, target:Creature, isZhugongFlag:boolean = false):UIDrops
     {
         let dropsNode = PoolManager.instance.getNode(this.dropNode, this.node);

         let uiDrops = dropsNode.getComponent(UIDrops);
         uiDrops.init(creature, itemId, count, target, isZhugongFlag);

         let uiWorldElement=dropsNode.getComponent(UIWorldElement);
         uiWorldElement.Owner = creature;
         uiWorldElement.height = uiDrops.height; 
         uiWorldElement.isExecute = false;
         uiWorldElement.isExecuteOnce=true;
         uiWorldElement.type = 3;
 
         uiWorldElement.id = this.ID;
         this.uiWorldElementMap.put(uiWorldElement.id, uiWorldElement);
         this.orderedElements.push(uiWorldElement);

         return uiDrops;
     }

    /**
     * 移除掉落
     */
    public RemoveDrops(uiDrops:UIDrops){
      try{
        if(uiDrops){
          let uiWorldElement = uiDrops.node.getComponent(UIWorldElement);
          this.uiWorldElementMap.remove(uiWorldElement.id);
          this._removeFromOrdered(uiWorldElement);

          uiDrops.node.removeFromParent();  // 将节点从父亲节点移除
          EventManager.Instance.removeAll(uiWorldElement);
          PoolManager.instance.putNode(uiDrops.node);  //回收到对象池
        }
      } catch(e) {
        console.error(e)
      }
    }


    public updateRendering(){
        // [PERF Pkg-O] Refresh the visibility-LOD camera AABB once per
        // render frame, BEFORE iterating elements. Each element's
        // updateRendering() then does a single 4-compare AABB test
        // against this shared cache, skipping convertToUINode for
        // off-camera owners. No-op when VisibilityLODOpt is disabled.
        VisibilityLODOpt.refreshBounds(
            BattleManager.Instance ? BattleManager.Instance.cameraComponent : null,
        );

        // [PERF Pkg-C] Walk the ordered list directly — replaces the
        // legacy for-in over uiWorldElementMap.data (Map-as-plain-object,
        // engine-defined iteration order, and a per-call HashMap.get()
        // round-trip).  Same iteration order on every client.
        const arr = this.orderedElements;
        for (let i = 0; i < arr.length; i++) {
            arr[i].updateRendering();
        }
    }

    onDestroy(){
        this.Clear();
    }
}

