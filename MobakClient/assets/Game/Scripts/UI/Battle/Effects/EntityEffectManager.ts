import { _decorator, instantiate, Node, Component, Vec3, AnimationComponent, Prefab, UITransform, Vec2, director, Settings, animation, ParticleSystem } from 'cc';
import { EffectType } from './EffectType';
import { EffectController } from './EffectController';
import { BattleManager } from '../Managers/BattleManager';
import { Bullet } from '../Models/Bullet';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { DataUtil } from '../../../Utils/DataUtil';
import { SkillDefine } from '../../../Data/SkillDefine';
import { AniState } from '../enums/AniState';
import { CreatureManager } from '../Managers/CreatureManager';
import { PoolManager } from '../../../Managers/PoolManager';
import { TeamType2 } from '../enums/TeamType2';
import { HashMap } from '../../../../../Scripts/Utils/HashMap';
import { NodeChildNodeCenter } from '../../Common/NodeChildNodeCenter';
const { ccclass, property } = _decorator;

@ccclass('EntityEffectManager')
export class EntityEffectManager extends Component{

    @property(Node)
    public Root:Node;
    @property([Node])
    public Props=new Array<Node>();
    @property([Node])
    public SkillTips=new Array<Node>();
    @property(Node)
    public friendTargetingCircle:Node;
    @property(Node)
    public friendDir:Node;
    @property(Node)
    public friendFocusCircle:Node;
    
    @property(Node)
    public desDirNode:Node;
    @property(Node)
    public desSelectedNode: Node;
    @property(Node)
    public desCircleNode: Node;
    @property(Node)
    public dotline: Node;
    @property(Node)
    public targetSelectedNode: Node;
    @property(Node)
    public dirNode: Node;

    //key=>name  value=>node
    private Effects = new HashMap();
    //key=>name  value=>posArr
    private posMap = new HashMap();

    public start()
    {
        this.Effects.clear();
        this.posMap.clear();

        let children = this?.Root?.children;
        if(this.Root !=null && children.length > 0)
        {
            for(let i = 0; i < children.length; i++)
            {
                let node = children[i];
                this.preloadCreate(node, true);
            }
        }
        if(this.Props != null)
        {
            for (let i = 0; i < this.Props.length; i++)
            {
                let node = this.Props[i];
                this.preloadCreate(node);
            }
        }
    }

    /**
     * 预创建
     */
    private preloadCreate(node:Node, isAlignToHeroScale : boolean = false){
        node.active = false;
        let nodeName = node.name;
        console.log('preloadCreate nodeName : ', nodeName);
        this.Effects.put(nodeName, node)
        if (isAlignToHeroScale) {
            node.setScale(this.node.scale);
            // let nodePos = new Vec3();
            // node.getPosition(nodePos);
            // node.setPosition(node.position.x, this.node.parent.position.y + node.position.y * this.node.scale.y, node.position.z);
            node.setPosition(node.position.x, node.position.y * this.node.scale.y, node.position.z);
        }
        this.posMap.put(nodeName, [node.position.x, node.position.y, node.position.z]);
        let count:number = 1;
        let effectController = node.getComponent(EffectController);
        if(effectController){
            count = effectController.preloadCount;
        }
        //创建对象池
        PoolManager.instance.preloadPool(node, count, nodeName+this.uuid);
    }

    private worldRotation_ = new Vec3();
    public PlayEffect3(name:string, isEffectFollowHero?:boolean, teamType2?:TeamType2) {
        let entityId = this.node['entityId'];
        let creature = CreatureManager.Instance.GetCreature(entityId);
        if(teamType2 || teamType2 >= 0){
            if(!creature || creature.teamType2 != teamType2){  //根据队伍类型进行筛选
                // console.log("PlayEffect3-----:", name, entityId, creature.teamType2, teamType2);
                return;
            }
        }
        //已经中断施法
        if(BattleGlobal.validateIsSkillInterrupt(creature)){
          return;
        }
        
        let prefab = this.Effects.get(name) as Node;
        let node = PoolManager.instance.getNode(prefab, undefined, undefined, name+this.uuid);   //获取对象实例
        
        // for (let i = 0; i < node.children.length; i++) {
        //     let childNode = node.children[i];
        //     let childPosVec = new Vec3();
        //     childNode.getPosition(childPosVec);
        //     childNode.setPosition(childPosVec.x * heroScale.x, childPosVec.y * heroScale.y, childPosVec.z * heroScale.z);
        // }
        if (node && prefab) {
            let heroScale = this.node.scale;
            node.setScale(heroScale);
            
            let allBattleEffectsNode =  BattleManager.Instance?.AllBattleEffectsNode;
            if(!allBattleEffectsNode || isEffectFollowHero){  //特效更随英雄、编辑测试运行
                // console.log('特效更随英雄============')
                creature.effectParentNode.addChild(node);
                node.position = prefab.position;
                node.rotation = prefab.rotation;
            }else{  //不跟随英雄的技能
                allBattleEffectsNode.addChild(node);
                node.worldPosition = this.node.worldPosition;
                node.worldRotation = this.node.worldRotation;
            }
            //获取角色实际旋转
            if(creature){
                creature.SkillMgr.setSkillEffectNode(creature.aniState, node);   //设置技能特效节点
                node.worldRotation.getEulerAngles(this.worldRotation_);
                this.worldRotation_.y = creature.logicRotation.y;
                node.setWorldRotationFromEuler(this.worldRotation_.x, this.worldRotation_.y, this.worldRotation_.z);
            }
            BattleGlobal.playParticleEffect(node);
            // if(creature.user && creature.user.nickname == "AA00100")console.log(node.name + '***PlayEffect3***' + name + " : " + isEffectFollowHero + " : " + teamType2 + " : " + node.worldPosition+',effectRot='+this.worldRotation_+'，entityId='+entityId);
            // console.log('???PlayEffect3 effectPos='+node.worldPosition+',effectRot='+this.worldRotation_+'，entityId='+entityId)
        }
    }


    /**
     * Bullet type effects
     */
    public PlayEffect2(type:EffectType,  name:string, target:Node, pos:Vec3, duration:number, bullet?:Bullet, isUseGlobalEffect?:boolean, scale?:number) :Node{
        if (type == EffectType.Bullet || type == EffectType.Hit || type == EffectType.Position) {
            let node = this.InstantiateEffect(name, isUseGlobalEffect);
            console.log('===PlayEffect2***' + name + " : " + type + " : " + pos + " : " + isUseGlobalEffect);
            ////console.log('bullet error : character scale : ', this.node.scale, ' : ', scale);
            if(node){
                // node.setScale(this.node.scale);
                // // let nodePos = new Vec3();
                // // node.getPosition(nodePos);
                // node.setPosition(node.position.x, this.node.parent.position.y + node.position.y * this.node.scale.y, node.position.z);

                if (bullet?.createPosOffset) {
                    let createPosOffset = bullet.createPosOffset as Vec3;
                    node.setPosition(node.position.x + createPosOffset.x, node.position.y + createPosOffset.y, node.position.z + createPosOffset.z);
                }

                // console.log('PlayEffect2 name='+name+',node=',node.worldPosition)
                let effectController = node.getComponent(EffectController);
                if(!effectController){
                    // console.log('not find prefab')
                    return;
                }
                // BattleManager.Instance.AllBattleEffectsNode.addChild(node);
                effectController.Init(type, this.node, target, pos, duration, bullet);

                BattleGlobal.playParticleEffect(node, undefined, scale);
                // if(duration) {
                //     BattleGlobal.playParticleEffect(node, undefined, scale, duration);
                // } else {
                //     BattleGlobal.playParticleEffect(node, undefined, scale);
                // }
                
                // console.log('===PlayEffect2 worldPosition=', name, node.worldPosition, 'pos=', pos)
            }
            return node;
        }else{            
            this.PlayEffect3(name);
        }
        return null;
    }

    public PlayEffectBulletRealCheck(type:EffectType, name:string, bullet:Bullet) {
        // console.log('***PlayEffectBulletRealCheck***' + name + " : " + bullet);
        if (type == EffectType.BulletRealCheck) {
            let node = this.InstantiateEffect(name);
            ////console.log('bullet error : character scale : ', this.node.scale, ' : ');

            // node.setScale(this.node.scale.x, this.node.scale.y, this.node.scale.z)

            if(node){
                let effectController = node.getComponent(EffectController);
                if(!effectController){
                    // let effectsNameStr = this.Effects.keys().join('，');
                    // console.log('not find prefab name='+name+'，effectsNameStr='+effectsNameStr)
                    return;
                }
                effectController.InitBulletRealCheck(type, bullet);                
                // BattleManager.Instance.AllBattleEffectsNode.addChild(node);
                // console.log('***PlayEffectBulletRealCheck***');
                BattleGlobal.playParticleEffect(node);
                // console.log('PlayEffectBulletRealCheck name='+name+',worldPosition=', node.worldPosition);
            }

        }
    }

    public PlayEffectBulletFromSky(type:EffectType, name:string, bullet:Bullet) {
        ////console.log('bullet error playEffectBulletFromSky is triggered');
        // console.log('***PlayEffectBulletRealCheck***' + name + " : " + bullet);
        let node = this.InstantiateEffect(name);
        ////console.log('bullet error : character scale : ', this.node.scale);
        // node.setScale(this.node.scale.x, this.node.scale.y, this.node.scale.z)

        if(node){
            let effectController = node.getComponent(EffectController);
            if(!effectController){
                // let effectsNameStr = this.Effects.keys().join('，');
                // console.log('not find prefab name='+name+'，effectsNameStr='+effectsNameStr)
                return;
            }
            effectController.InitBulletFromSky(type, bullet);                
            // BattleManager.Instance.AllBattleEffectsNode.addChild(node);
            // console.log('***PlayEffectBulletRealCheck***');
            BattleGlobal.playParticleEffect(node);
            // console.log('PlayEffectBulletRealCheck name='+name+',worldPosition=', node.worldPosition);
        }
    }

    private nodeCurrentPosition = new Vec3();
    public InstantiateEffect(name:string, isUseGlobalEffect?:boolean):Node {
        // console.log('***InstantiateEffect***' + name + " : " + isUseGlobalEffect);
        let prefab:Node = null;
        let go:Node = null;
        if(isUseGlobalEffect){
            go = PoolManager.instance.getNode2(name);
            prefab = go;
        }else{
            prefab = this.Effects.get(name) as Node;
            // let go = PoolManager.instance.getNode2(name+this.uuid);  //获取对象实例
            go = PoolManager.instance.getNode(prefab, undefined, undefined, name+this.uuid);   //获取对象实例

        }
        if(go && prefab && this.node.parent) {            
            BattleManager.Instance.AllBattleEffectsNode.addChild(go);
            
           this.node.parent.getWorldPosition(this.nodeCurrentPosition);   
           let posArr =  this.posMap.get(name);
           if(posArr){
             this.nodeCurrentPosition.add3f(posArr[0], posArr[1], posArr[2]);
           }

            go.worldPosition = this.nodeCurrentPosition;
            go.worldRotation = prefab.worldRotation;
           
            // if(name == 'bullet'){
            //     console.log('InstantiateEffect bullet worldPosition=', go.worldPosition, go.position)
            // }
            return go;
        }
        return null;
    }

    public PlayBoneEffect(id : number, isShow : boolean) {
        console.log('bone effect id : ' + id  + ' is show : ' + isShow);
        this.Props[id].active = isShow;

        if (isShow) {
            let particleScript = this.Props[id].getComponent(ParticleSystem);
            if (particleScript) {
                particleScript.stop();
                particleScript.clear();
                particleScript.play();
            }

            for (let i = 0; i < this.Props[id].children.length; i++) {
                const childParticleNode = this.Props[id].children[i];
                let particleScript = childParticleNode.getComponent(ParticleSystem);
                if (particleScript) {
                    particleScript.stop();
                    particleScript.clear();
                    particleScript.play();
                }
            }

            // this.Props[id].getComponent(ParticleSystem).enabled = true;

        } else {
            // this.Props[id].getComponent(ParticleSystem).pause();
            // this.Props[id].getComponent(ParticleSystem).stop();
            // this.Props[id].getComponent(ParticleSystem).clear();
            // this.Props[id].getComponent(ParticleSystem).enabled = false;
        }
    }


    /**
     * 延迟显示
     * @param delayTime 延迟时间
     */
    public DelayShow(delayTime:number, aniState:AniState){
        let this_ = this;
        setTimeout(function(){
          this_.node.active = true;
          //设置残影播放动画
          if(aniState){
              let animationController = this_.node.getComponent(animation.AnimationController);
              BattleGlobal.SetAnim(aniState, true, animationController);
              animationController.setValue(AniState[AniState.IsGhost], true);  //设置为残影
          }
        }, delayTime)
    } 

    // added by kky1106 for ram test
    public onDestroy (){
        //console.log("====EntityEffectManager onDestroy===");

        this.Effects.clear();
        this.posMap.clear();

        this.Props = null;
        this.SkillTips = null;
    }
    // ---end

}