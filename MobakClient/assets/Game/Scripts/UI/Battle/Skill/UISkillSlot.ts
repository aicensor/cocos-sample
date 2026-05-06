import { _decorator, Component, Node, Rect, Sprite, Vec3, Label, input, Input, Vec2, UITransform, MeshRenderer, Color, CCString, Quat, Material, game, SpriteFrame, view, Size, debug, CapsuleColliderComponent, instantiate } from 'cc';
import { DataManager } from "../../../Managers/DataManager";
import { Skill } from '../Models/Skill';
import { TargetType } from '../enums/TargetType';
import { BattleManager } from '../Managers/BattleManager';
import { OptType } from '../enums/OptType';
import { SkillType } from '../enums/SkillType';
import { EventType } from '../../Common/Event/EventType';
import { MathUtil } from '../../../Utils/MathUtil';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { SkillTipsType } from '../enums/SkillTipsType';
import { TeamType2 } from '../enums/TeamType2';
import { CreatureManager } from '../Managers/CreatureManager';
import { LogicRenderConvert } from '../Utils/LogicRenderConvert';
import { Util } from '../../../Utils/Util';
import { Creature } from '../Enities/Creature';
import { ShapeType } from '../enums/ShapeType';
import { EventManager } from '../../Common/Event/EventManager';
import { BattleData } from '../Utils/BattleData';
import Decimal from 'decimal.js';
import { SkillDefine } from '../../../Data/SkillDefine';
import { UISkillDescPanel } from '../../SkillDescPanel/UISkillDescPanel';
import { UIManager } from '../../../../../Scripts/UI/Common/UIManager';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';
import { SkillStatus } from '../enums/SkillStatus';
import { AniState } from '../enums/AniState';
import { NetConfig } from '../../../Network/NetConfig';
const { ccclass, property } = _decorator;

@ccclass('UISkillSlot')
export class UISkillSlot extends Component {

    @property(Sprite)
    public icon: Sprite = null;
    @property(Sprite)
    public overlay: Sprite = null;
    @property(Label)
    public cdText: Label = null;
    @property(Label)
    public sketchText: Label = null;

    
    @property(CCString)
    public type: String = '';
    @property(Sprite)
    public skillStartBg: Sprite = null;  //技能控制按钮背景
    @property(Sprite)
    public skillMoveFont: Sprite = null;  //技能控制按钮
    @property(Sprite)
    public cancelCasting: Sprite = null;  //取消技能按钮
    @property(Node)
    public normalEffectNode: Node = null;  //普攻特效
    @property(Node)
    public disableNode: Node = null;  //禁用图片节点

    public iconNormal: SpriteFrame = null;   //正常
    @property(SpriteFrame)
    public iconSelected: SpriteFrame = null;  //选中

    @property(Node)
    public ziDongFontNode: Node = null;  //ai自动字体节点
    @property(Sprite)
    public skillActionProgress: Sprite = null;  //技能中断进度
    @property(Node)
    public stopCastingEffectNode: Node = null;  //停止施法特效

    @property(Node)
    public levelProgressNode: Node = null;  //停止施法特效
    
    @property(Node)
    public lightningEffectNode: Node = null;  //技能中断进度

    @property(Sprite)
    public attackSkillLifeTimeProgress: Sprite = null;  //技能中断进度

    @property(Node)
    public skillRechargeParticleNode: Node = null;  //技能中断进度

    //added by vincent
    @property(Label)
    public subsequentCount: Label = null;  //停止施法特效
    private subsequentIndex = 0;
    static Instance: any;
    actionTime: number;

    @property(Label)
    public stackCountLabel: Label = null;  // iro add for ashe skill1 logic, same as subsequentCount label but redefined it to avoid conflict with ahri skill 3 logic
    // Use this for initialization

    @property(Node)
    public stackIsFullNode: Node = null;  //技能中断进度

    @property(Node)
    public skillIsInControlNode: Node = null;  //技能中断进度
    
    public skill: Skill;
    public childSkillOnAttack : Skill;

    // private overlaySpeed: number = 0;
    // private cdRemain: number = 0;

    private startMoveVec2 = new Vec2();   //开始移动点位置
    private currentMoveVec2 = new Vec2();   //当前移动点位置
    private endMoveVec2 = new Vec2();   //结束移动点位置

    private moveInFlag: boolean = false; //是否移动中
    private radius: number;  //技能按钮半径
    private cancelCastingRadius: number;  //取消技能按钮半径

    private skillStartBgRadius: number;  //技能点击按钮半径
    private isTouchStart: boolean = false; //是否触发开始了
    private isControlSkill: boolean = false;  //是否控制型技能

    private skillTipNode: Node;  //选择范围技能
    private selectedRangeNode: Node;  //选择范围技能
    private straightLineNode: Node;  //直线
    private dirNode: Node;  //方向
    private sectorNode: Node;  //扇形
    private desSelectedNode:Node;  //选中目标
    private desDirNode: Node;  //指定型方向箭头
    private desCircleNode: Node;  //指定型圆圈
    private dirDegree: number = 0;  //方向性技能角度
    private searchCreatureArr: Array<Creature> = [];
    private currentSize:Size = new Size();
    private touchTempVec2 = new Vec2();
    private targetSelectedNode:Node; //目标选择节点
    private rangeBgNode: Node = null;
    private dotLine: Node = null;

    private friendSelectedNode: Node = null;
    private friendRangeSelectedNode: Node = null;
    private friendDirNode: Node;
    private friendFocusNode: Node;

    private childSkillIdOnAttack : number = -1;
    private parentSkillIdOnAttack : number = -1;

    private parentSkillContextLogicPosX;
    private parentSkillContextLogicPosZ;
    private parentSkillContextDirDegree;

    private active : boolean = true;

    private isControllingBulletTypeSkill: boolean = false;


    start() {
        this.overlay.enabled = false;
        this.cdText.enabled = false;

        //按钮半径
        let nodeRect = this.getComponent(UITransform).getBoundingBox();
        this.radius = nodeRect.width / 2;

        //取消按钮半径
        let cancelCastingNodeRect = this.cancelCasting.node.getComponent(UITransform).getBoundingBox();
        this.cancelCastingRadius = cancelCastingNodeRect.width / 2;


        input.on(Input.EventType.TOUCH_START, this.OnTouchStart, this);
        this.skillStartBgRadius = this.skillStartBg.getComponent(UITransform).getBoundingBox().width / 2;
        input.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this)
        input.on(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this)

        EventManager.Instance.addListener(EventType.OnDisableSkillUpdate, this.RefreshDisabledSkill, this);
        EventManager.Instance.addListener(EventType.OnBattleGameIn, this.RefreshDisabledSkill, this);
        if(this.icon) {
           this.iconNormal = this.icon.spriteFrame;
        }
        this.currentSize = view.getVisibleSize();
        EventManager.Instance.addListener(EventType.OnMyDeathUI, this.OnMyDeathUI, this);

        if (this.type == 'Normal') {
            EventManager.Instance.addListener(EventType.OnAttackSkillUpdate, this.OnAttackSkillUpdate, this);
        }

    }

    private OnAttackSkillUpdate([isActive, childSkillIdOnAttack, parentSkillIdOnAttack, parentSkillContextLogicPosX, parentSkillContextLogicPosZ, parentSkillContextDirDegress]) {
    // private OnAttackSkillUpdate([[castedAttackSkillId, attackSkillId, isTimeOut, attackSkillContextLogicPosX, attackSkillContextLogicPosZ, attackSkillContextDirDegress]]) {
        console.log('skill error UISkillSlot dispatched castedAttackSkillId : ', childSkillIdOnAttack);
        console.log('skill error UISkillSlot dispatched attackSkillId : ', parentSkillIdOnAttack);
        if (isActive) {
            this.lightningEffectNode.active = true;
            this.childSkillIdOnAttack = childSkillIdOnAttack;
            this.parentSkillIdOnAttack = parentSkillIdOnAttack;
            this.parentSkillContextLogicPosX = parentSkillContextLogicPosX;
            this.parentSkillContextLogicPosZ = parentSkillContextLogicPosZ;
            this.parentSkillContextDirDegree = parentSkillContextDirDegress;
            BattleManager.Instance.currentCharacter.SetAnim(AniState.IsChangeMoveAni, true);
        } else {
            this.lightningEffectNode.active = false;
            BattleManager.Instance.currentCharacter.SetAnim(AniState.IsChangeMoveAni, false);
        }
    }

    private controlBulletTimer:any;

    private OnControlBulletUpdate([[isStart]]) {
        console.log('controlskill error OnControlBulletUpdate event received in uiSkillSlot isStartBullet : ', isStart);
        if (isStart) {
            if (this.controlBulletTimer) {
                clearInterval(this.controlBulletTimer);
            }
            this.skillRechargeParticleNode.active = true;
            this.isControllingBulletTypeSkill = true;
            this.controlBulletTimer = setInterval(() => {
                BattleData.frameHandle.opt = OptType.SkillRocker;
                BattleData.frameHandle.optValue1 = this.skill.Define.ID;
                BattleData.frameHandle.optValue2 = this.dirDegree;
            }, NetConfig.frameTime);
            // if (this.isControlBulletTypeSkill) {
            //     BattleData.frameHandle.opt = OptType.SkillRocker;
            //     BattleData.frameHandle.optValue1 = this.skill.Define.ID;
            //     BattleData.frameHandle.optValue2 = this.dirDegree;
            //     //console.log('controlskill error - skill-Define-ID in optvalue : ', BattleData.frameHandle.optValue1);
            //     // //console.log('controlskill error - dirDegree in optvalue2 : ', BattleData.frameHandle.optValue2);
            //     //console.log('controlskill error - angle error - uiskill slot optvalue2 :  ', BattleData.frameHandle.optValue2);
    
            //     return;
            // }
        } else {
            if (this.controlBulletTimer) {
                clearInterval(this.controlBulletTimer);
            }
            this.skillRechargeParticleNode.active = false;
            this.isControllingBulletTypeSkill = false;
            this.moveInFlag = false;
        }
    }

    /**
     * 刷新禁用技能
     */
    private RefreshDisabledSkill(){
        let currentCharacter = BattleManager.Instance.currentCharacter;
        if(currentCharacter){
          this.disableNode.active = currentCharacter.battleAttribute.CanDisableSkillCount > 0;
        }
    }

    private normalColor: Color = new Color(255, 255, 255);  //正常颜色
    private redColor: Color = new Color(255, 0, 0, 90);  //红色
    private blueColor: Color = new Color(0, 255, 255);  //蓝色
    private activeColor: Color = new Color(76, 255, 61);

    /**
     * 修改材质颜色
     * @param pointX 
     * @param pointY 
     */
    private updateMaterialColor(pointX: number, pointY: number, isTouchStart:boolean=false) {
        //判断移动到技能取消按钮位置
        let isCollideFlag = MathUtil.CollidePointAndCircle2(pointX, pointY, this.cancelCasting.node.worldPosition.x, this.cancelCasting.node.worldPosition.y, this.cancelCastingRadius);
        //修改颜色变红
        let childrenArr = BattleManager.Instance.MyBattleItemNode.children;
        for (let i = 0; i < childrenArr.length; i++) {
            let node = childrenArr[i];
            if(node.name == SkillTipsType[SkillTipsType.DesSelected]){ //指向型选中
              continue;
            }
                let material = node.getComponent(MeshRenderer)?.getSharedMaterial(0);
                if(material){
                   this.SetMaterialMainColor(node.name, material, isCollideFlag);
                }else{
                    let childrens = node.children;
                    for(let childNode of childrens){
                        material = childNode.getComponent(MeshRenderer)?.getSharedMaterial(0);                        
                        this.SetMaterialMainColor(node.name, material, isCollideFlag);
                    }
                }
        }
        this.cancelCasting.color = (isCollideFlag ? this.redColor : this.blueColor);
    }

    public SetMaterialMainColor(skillTipsTypeName:string, material:Material, isCollideFlag:boolean){
        if(!material){
            return;
        }
        material.setProperty('mainColor', isCollideFlag ? this.redColor : 
        ((skillTipsTypeName == SkillTipsType[SkillTipsType.Sector] || skillTipsTypeName == SkillTipsType[SkillTipsType.SelectedRange]
         || skillTipsTypeName == SkillTipsType[SkillTipsType.RangeBg] || skillTipsTypeName == SkillTipsType[SkillTipsType.DesDir]
         || skillTipsTypeName == SkillTipsType[SkillTipsType.DesCircle] || skillTipsTypeName == SkillTipsType[SkillTipsType.FriendDir] || skillTipsTypeName == SkillTipsType[SkillTipsType.FriendRangeSelected] || skillTipsTypeName == SkillTipsType[SkillTipsType.Dir]) 
        ? this.blueColor : this.normalColor));
    }

    /**
     * 查找生物
     */
    private SearchCreature(skillDefine:SkillDefine){
        let currentCharacter = BattleManager.Instance.currentCharacter;
        //查找范围中的目标
        let positionX = currentCharacter.logicPosition.x;
        let positionZ = currentCharacter.logicPosition.z;
        let radius = skillDefine.CastRange;
        let blowsNum = skillDefine.BlowsNum || -1;
        this.searchCreatureArr = CreatureManager.Instance.FindUnitsInRange(positionX, positionZ, LogicRenderConvert.RenderToLogic_Value(radius), blowsNum, currentCharacter.teamType2, true, ShapeType.circle, undefined, undefined, undefined, true, 
        undefined, undefined, undefined, 1);
    }


    // Get the target list in 2*castRange
    private _SearchCreature(skillDefine: SkillDefine):any {
        let currentCharacter = BattleManager.Instance.currentCharacter;
        //查找范围中的目标
        let positionX = currentCharacter.logicPosition.x;
        let positionZ = currentCharacter.logicPosition.z;
        let radius = skillDefine.CastRange * 2;
        let blowsNum = skillDefine.BlowsNum || -1;
        let searchCreatureArr = CreatureManager.Instance.FindUnitsInRange(positionX, positionZ, LogicRenderConvert.RenderToLogic_Value(radius), blowsNum, currentCharacter.teamType2, true, ShapeType.circle, undefined, undefined, undefined, true, 
        undefined, undefined, undefined, 1);
        return searchCreatureArr;
    }

    private bgVec3Temp = new Vec3();   //技能背景临时坐标
    private selectorVec3Temp = new Vec3();   //技能选择器临时坐标
    private timeoutTimer:any;  

    /**
     * 关闭技能描述ui
     */
    private closeUiSkillDescPanel(){
        clearTimeout(this.timeoutTimer);
        UIManager.Instance.Close('UISkillDescPanel');
    }

     /**
     * Skill button touch start
     */
    private OnTouchStart(e) {
        if (!this.skill) {
            return;
        }
        e.getUIStartLocation(this.touchTempVec2);  //开始移动点
        if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动无效
            return;
        }
        this.startMoveVec2.set(this.touchTempVec2.x, this.touchTempVec2.y);

        let isCollideFlag = MathUtil.CollidePointAndCircle2(this.startMoveVec2.x, this.startMoveVec2.y, this.node.worldPosition.x, this.node.worldPosition.y, this.radius);
        if (!isCollideFlag) {
            return;
        }        
        console.log('UISkillSlot OnTouchStart');
        BattleGlobal.isTouchSkillBtnFlag = true;
        this.isTouchStart = true;


        let skillDefine;
        let skillType = this.skill.Define.Type.toString();
        switch(skillType) {
            case SkillType[SkillType.Normal] :
                skillDefine = this.skill.getNewDefine();  // get combo attack skill define

                Util.btnTouchStartAni(this.node);
                if( skillDefine.Type&& (skillDefine.Type.toString() == SkillType[SkillType.Normal])){  
                    if(this.normalEffectNode){
                        this.normalEffectNode.active = true;
                    }                    
                }
                this.moveInFlag = true;
                break;

            case SkillType[SkillType.ZiDong] :
            case SkillType[SkillType.HuiCheng] :
                this.moveInFlag = true;

                skillDefine = this.skill.Define;

                break;

            case SkillType[SkillType.Skill1] : 
            case SkillType[SkillType.Skill2] : 
            case SkillType[SkillType.Skill3] : 
            case SkillType[SkillType.Skill4] :

                // show skill description
                this.closeUiSkillDescPanel();
                let this_ = this;
                // this.timeoutTimer = setTimeout(async function(){
                //     let define = this_.skill.Define;
                //     let uiSkillDescPanel = await UIManager.Instance.show("UISkillDescPanel", undefined, false) as UISkillDescPanel;
                //     uiSkillDescPanel.show(define, this_.node, -200, 200);  
                // }, 1000);

                // return if skillLv is 0 or if cooldown is > 0
                if (this.skill.skillLv == 0 || this.skill.cd > 0) return;

                Util.btnTouchStartAni(this.node);

                skillDefine = this.skill.Define;

                this.moveInFlag = true;
                break;

            default : 
                break;
        }
    //     if(skillType && skillType.toString() != SkillType[SkillType.Normal]
    //       && skillType.toString() != SkillType[SkillType.ZiDong]
    //       && skillType.toString() != SkillType[SkillType.HuiCheng]){
    //         this.closeUiSkillDescPanel();
    //         let this_ = this;
    //         this.timeoutTimer = setTimeout(async function(){
    //             let define = this_.skill.Define;
    //             // let uiSkillDescPanel = await UIManager.Instance.show("UISkillDescPanel", undefined, false) as UISkillDescPanel;
    //             // uiSkillDescPanel.show(define, this_.node, -200, 200);  
    //         }, 1000)
    //    }
    //    //console.log('controlskill error - this.isControllingSkill value  in touch OnTOuchStart : ', this.isControllingBulletTypeSkill);

    //    if (!this.active || this.overlay.enabled && !this.isControllingBulletTypeSkill) {
    //     return;
    //    }
        //console.log('controlskill error - OnTouchStart');
        // BattleGlobal.isTouchSkillBtnFlag = true;
        
        // let skillDefine = this.skill.getNewDefine();  //获取最新的技能定义
        // if(this.skill.isCanCancelCasting()){  //技能中断点击
        //     Util.btnTouchStartAni(this.node);
        //     this.moveInFlag = true;
        //     //console.log('controlskill error - set moveInFlag to true');
        //     this.isTouchStart = true;            
        //     return;
        // }
        
        // if (this.skill.cd > 0 && !this.isControllingBulletTypeSkill) {
        //     if(skillDefine.Type && skillDefine.Type.toString() == SkillType[SkillType.Normal]){  
        //         Util.btnTouchStartAni(this.node);
        //         if(this.normalEffectNode){
        //             this.normalEffectNode.active = true;
        //         }                    
        //     }
        //     return;
        // }else{
        //     Util.btnTouchStartAni(this.node);
        //     if( skillDefine.Type&& (skillDefine.Type.toString() == SkillType[SkillType.Normal])){  
        //         if(this.normalEffectNode){
        //             this.normalEffectNode.active = true;
        //         }                    
        //     }
        // }

        // this.moveInFlag = true;
        // //console.log('controlskill error - set moveInFlag to true');

        // this.isTouchStart = true;
        if(skillDefine.CastTarget.toString() == TargetType[TargetType.Buff]){  //buff
            return;
        }

        let isShowControlBtn: boolean = true;  //AAAAA AAAAAA
        let isShowSkillTipsRange: boolean = true;  //AAAAAAA AAAAAA
        if (skillDefine.CastTarget.toString() == TargetType[TargetType.RangeTarget]) {  //AAAA
            isShowControlBtn = false;
        }
        if (isShowControlBtn) {  //AAAAAA
            this.skillStartBg.node.setWorldPosition(this.startMoveVec2.x, this.startMoveVec2.y, 0);
            this.skillMoveFont.node.setWorldPosition(this.startMoveVec2.x, this.startMoveVec2.y, 0);

            this.skillStartBg.node.active = true;
            this.skillMoveFont.node.active = true;
            this.isControlSkill = true;
        } else {
            this.skillStartBg.node.active = false;
            this.skillMoveFont.node.active = false;
            this.isControlSkill = false;
        }

        if (this.isControllingBulletTypeSkill) return;
        
        let currentCharacter = BattleManager.Instance.currentCharacter;
        //AAAAAAA AA
        let positionX = currentCharacter.logicPosition.x;
        let positionZ = currentCharacter.logicPosition.z;
        // let radius = skillDefine.CastRange;
        // let blowsNum = skillDefine.BlowsNum || -1;
        this.SearchCreature(skillDefine);
        let creatureArr = this._SearchCreature(skillDefine);
        console.log("UISkillSlot.touchStart(): creatureArr = ", creatureArr);
        let selectedRangeNodePositionX;
        let selectedRangeNodePositionY;
        if (this.searchCreatureArr.length > 0 && skillDefine.CastTarget.toString() != TargetType[TargetType.Dir]) {  //存在敌人并且非方向型技能，则看向第一个目标
            let creature;
            if(creatureArr) {
                creature = creatureArr[0];
            } else {
                creature = this.searchCreatureArr[0];
            }
            
            // console.log('存在敌人，则看向第一个目标，英雄优先 name=' + creature.characterDefine.Name)

            let angle = Math.round(MathUtil.GetAngle(creature.logicPosition.z - positionZ, creature.logicPosition.x - positionX));           
            angle = BattleGlobal.AngleRangeHandle(angle);
            this.dirDegree = 180 + angle;

            if (skillDefine.CastTarget.toString() == TargetType[TargetType.SelectedRange] || 
                skillDefine.CastTarget.toString() == TargetType[TargetType.Des]) {  //选择范围、指定目标型
                let len = LogicRenderConvert.LogicToRender_Value(MathUtil.GetDistance(positionX, positionZ, creature.logicPosition.x, creature.logicPosition.z));
                let castRange = skillDefine.CastRange * 2;
                if(skillDefine.CastTarget.toString() == TargetType[TargetType.SelectedRange]){  //选择范围
                    castRange -= skillDefine.AOERange * 2;  //释放范围
                }else{  //指定目标型
                    castRange -= BattleGlobal.desCircleRadius * 2;  //释放范围
                }
                
                if (len <= castRange / 2) {   //圆范围内
                    let scaleX = LogicRenderConvert.LogicToRender_Value(creature.logicPosition.x - positionX) / castRange;
                    let scaleY = LogicRenderConvert.LogicToRender_Value(creature.logicPosition.z - positionZ) / castRange;
                    selectedRangeNodePositionX = castRange * scaleX;
                    selectedRangeNodePositionY = castRange * scaleY;
                } else { //圆范围外，求圆上点位置
                    let yuanX = LogicRenderConvert.LogicToRender_Value(creature.logicPosition.x - positionX) / len * (castRange / 2);
                    let yuanY = LogicRenderConvert.LogicToRender_Value(creature.logicPosition.z - positionZ) / len * (castRange / 2);
                    selectedRangeNodePositionX = yuanX;
                    selectedRangeNodePositionY = yuanY;
                }
            }
        } else {  //玩家面向
            this.dirDegree = Math.round(180 + currentCharacter.logicRotation.y);
            if (skillDefine.CastTarget.toString() == TargetType[TargetType.SelectedRange] ||
                skillDefine.CastTarget.toString() == TargetType[TargetType.Des]) {  //选择范围、指定目标型
                let angle = BattleGlobal.AngleRangeHandle(Math.round(currentCharacter.logicRotation.y));
                
                let rockerSpeedVo = DataManager.Instance.rockerSpeeds[angle];
                if (!rockerSpeedVo) {
                    return;
                }

                let castRange = skillDefine.CastRange;
                if(skillDefine.CastTarget.toString() == TargetType[TargetType.SelectedRange]){  //选择范围
                    castRange -= skillDefine.AOERange;  //释放范围
                }else{  //指定目标型
                    castRange -= BattleGlobal.desCircleRadius;  //释放范围
                }

                selectedRangeNodePositionX = castRange * rockerSpeedVo.x * 0.01;
                selectedRangeNodePositionY = castRange * rockerSpeedVo.y * 0.01;
                console.log('选择范围 angle=' + angle + '，selectedRangeNodePositionX=' + selectedRangeNodePositionX + '，selectedRangeNodePositionY=' + selectedRangeNodePositionY)
            }
        }

        if (isShowSkillTipsRange) {  //显示技能提示范围
            //显示技能提示范围
            let castRange = skillDefine.CastRange * 2;  //释放范围
            if (skillDefine.CastTarget.toString() == TargetType[TargetType.SelectedRange]) {  //选择范围
                castRange -= skillDefine.AOERange * 2;
            }
            this.rangeBgNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.RangeBg]) as Node;
            this.rangeBgNode.setPosition(0, 0, 0);

            this.bgVec3Temp.set(castRange, castRange, castRange);
            
            this.rangeBgNode.scale = this.bgVec3Temp;
            const shouldShowRangeBackground = skillDefine && !skillDefine.InvisibleRangeBg;

            if (shouldShowRangeBackground) {
                BattleManager.Instance.MyBattleItemNode.addChild(this.rangeBgNode);
            }
            
            // BattleGlobal.logStr += 'castRange='+castRange;
            if (isShowControlBtn || this.skill.Define.IsUseCustomSkillTip) {  //显示控制按钮

                switch (skillDefine.Type.toString()) {
                    case SkillType[SkillType.Skill1]:
                        this.skillTipNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.SkillTips[0];
                        console.log('test hero skill1 clicked');
                        break;
                    case SkillType[SkillType.Skill2]:
                        this.skillTipNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.SkillTips[1];

                        console.log('test hero skill2 clicked');
                        break;
                    case SkillType[SkillType.Skill3]:
                        this.skillTipNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.SkillTips[2];
                        console.log('test hero skill3 clicked');
                        break;
                    case SkillType[SkillType.Skill4]:
                        this.skillTipNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.SkillTips[3];

                        console.log('test hero skill4 clicked');
                        break;
                    default:
                        break;
                }
                if (this.skillTipNode) {
                    this.skillTipNode.active = true;
                }
                //显示技能攻击范围
                if (skillDefine.CastTarget.toString() == TargetType[TargetType.SelectedRange]) {  //选择范围
                    if (this.skill.Define.IsUseCustomSkillTip) {
                        this.selectedRangeNode = this.skillTipNode;
                    } else {
                        this.selectedRangeNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.SelectedRange]) as Node;
                    }
                    this.selectedRangeNode.active = true;
                    this.selectedRangeNode.setPosition(selectedRangeNodePositionX, 0, selectedRangeNodePositionY);
                    let AOERange = skillDefine.AOERange * 2;  //攻击范围
                    this.selectorVec3Temp.set(AOERange, AOERange, this.selectedRangeNode.scale.z);
                    this.selectedRangeNode.scale = this.selectorVec3Temp;
                    BattleManager.Instance.MyBattleItemNode.addChild(this.selectedRangeNode);
                } else if (skillDefine.CastTarget.toString() == TargetType[TargetType.StraightLine]) {  //直线
                    console.log('直线=======================')
                    if (this.skill.Define.IsUseCustomSkillTip) {
                        this.straightLineNode = this.skillTipNode;
                    } else {
                        this.straightLineNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.StraightLine]) as Node;
                    }
                    // this.straightLineNode = this.skillTipNode;
                    this.straightLineNode.setPosition(0, 0, 0);

                    this.straightLineNode.setRotationFromEuler(-90, this.dirDegree, 0);
                    this.selectorVec3Temp.set(skillDefine.BulletWidth, castRange, this.straightLineNode.scale.z)
                    this.straightLineNode.scale = this.selectorVec3Temp;
                    BattleManager.Instance.MyBattleItemNode.addChild(this.straightLineNode);
                } else if (skillDefine.CastTarget.toString() == TargetType[TargetType.Dir]) {  //方向
                    console.log('方向')
                    if (this.skill.Define.IsUseCustomSkillTip) {
                        this.dirNode = this.skillTipNode;
                    } else {
                        this.dirNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.Dir]) as Node;
                    }

                    if(BattleManager.Instance.currentCharacter.EntityEffectMgr.dirNode) {
                        this.dirNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.dirNode as Node;
                    }
                    this.dirNode.setPosition(0, 0, 0);

                    this.dirNode.setRotationFromEuler(-90, this.dirDegree, 0);
                    this.selectorVec3Temp.set(this.dirNode.scale.x, castRange, this.dirNode.scale.z);
                    this.dirNode.scale = this.selectorVec3Temp;
                    BattleManager.Instance.MyBattleItemNode.addChild(this.dirNode);
                } else if(skillDefine.CastTarget.toString() == TargetType[TargetType.Sector]){  //扇形
                    console.log('扇形')
                    if (this.skill.Define.IsUseCustomSkillTip) {
                        this.sectorNode = this.skillTipNode;
                    } else {
                        this.sectorNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.Sector]) as Node;
                    }
                    this.sectorNode.setPosition(0, 0, 0);
                    this.sectorNode.setRotationFromEuler(-90 ,this.dirDegree , 0);
                    this.selectorVec3Temp.set(castRange, castRange , this.sectorNode.scale.z); 
                    this.sectorNode.scale = this.selectorVec3Temp;
                    if (this.skill.Define.BulletCount && this.skill.Define.BulletAngleDiff) {   // generating bullet type is base on Bullet count
                        let bulletCountBySkillLv = this.skill.getValueBySkillLv(this.skill.Define.BulletCount);
                        let angle = (bulletCountBySkillLv - 1) * this.skill.Define.BulletAngleDiff;
                        let offSet = 5;
                        // let vecTemp = new Vec3(skillDefine.BulletWidth, castRange, 1);
                        let vecTemp = new Vec3(skillDefine.BulletWidth / this.sectorNode.scale.x, 1, 1);

                        let midStraightLineNode = instantiate(BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.StraightLine]) as Node);
                            
                        // this.straightLineNode = this.skillTipNode;
                        midStraightLineNode.setPosition(0, 0, 0);
    
                        midStraightLineNode.setRotationFromEuler(0, 0, 0);
                        midStraightLineNode.scale = vecTemp;
                        this.sectorNode.addChild(midStraightLineNode);

                        for (let i = 0; i < Math.floor( bulletCountBySkillLv / 2); i++) {
                            let angleDiff = ( i + 1 ) * this.skill.Define.BulletAngleDiff;
                            console.log('bullet angle diff : ', angleDiff);
                            let leftStraightLineNode = instantiate(BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.StraightLine]) as Node);
                            
                            // this.straightLineNode = this.skillTipNode;
                            leftStraightLineNode.setPosition(0, 0, 0);
        
                            leftStraightLineNode.setRotationFromEuler(0, 0, angleDiff);
                            leftStraightLineNode.scale = vecTemp;
                            this.sectorNode.addChild(leftStraightLineNode);

                            let rightStraightLineNode = instantiate(BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.StraightLine]) as Node);
                            // this.straightLineNode = this.skillTipNode;
                            rightStraightLineNode.setPosition(0, 0, 0);
        
                            rightStraightLineNode.setRotationFromEuler(0, 0, -angleDiff);
                            rightStraightLineNode.scale = vecTemp;
                            this.sectorNode.addChild(rightStraightLineNode);
                        }
                        this.sectorNode.getComponent(MeshRenderer).enabled = false; //设置角度
                        // this.sectorNode.getComponent(MeshRenderer).getSharedMaterial(0).setProperty('angle', angle); //设置角度
                    } else {
                        let angle = this.skill.Define.AngleRange;
                        this.sectorNode.getComponent(MeshRenderer).getSharedMaterial(0).setProperty('angle', angle); //设置角度
                    }

                    BattleManager.Instance.MyBattleItemNode.addChild(this.sectorNode);
                } else if (skillDefine.CastTarget.toString() == TargetType[TargetType.Des]) {  //指定目标型
                    //
                    if(BattleManager.Instance.currentCharacter.EntityEffectMgr.desDirNode) {
                        this.desDirNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.desDirNode as Node;
                    } else {
                        if (this.skill.Define.IsUseCustomSkillTip) {
                            this.desDirNode = this.skillTipNode;
                        } else {
                        this.desDirNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.DesDir]) as Node;

                        }
                    }
                    //
                    this.desSelectedNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.DesSelected]) as Node;

                    this.targetSelectedNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.TargetSelected]) as Node;

                    
                    //if(this.searchCreatureArr.length > 0 || skillDefine.isNoTargetCast){   //目标存在或无目标可以释放                             
                      //方向箭头        
                    this.desDirNode.setPosition(0, 0, 0);
                    this.desDirNode.setRotationFromEuler(-90, this.dirDegree, 0);

                    if(this.skill.Define.ExternalRadius) {
                        this.selectorVec3Temp.set(this.desDirNode.scale.x, castRange + this.skill.Define.ExternalRadius, this.desDirNode.scale.z);
                    } else {
                        this.selectorVec3Temp.set(this.desDirNode.scale.x, castRange, this.desDirNode.scale.z);
                    }
                    
                    this.desDirNode.scale = this.selectorVec3Temp;
                    BattleManager.Instance.MyBattleItemNode.addChild(this.desDirNode);

                    //圆圈
                    if(BattleManager.Instance.currentCharacter.EntityEffectMgr.desCircleNode) {
                        this.desCircleNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.desCircleNode as Node;
                        this.desCircleNode.setScale(1, 1, 1);
                    } else {
                        this.desCircleNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.DesCircle]) as Node;
                    }
                    
                    this.desCircleNode.setRotationFromEuler(-90, this.dirDegree, 0);
                    this.desCircleNode.setPosition(selectedRangeNodePositionX, 0, selectedRangeNodePositionY);
                    BattleManager.Instance.MyBattleItemNode.addChild(this.desCircleNode);
                  //}
                } else if(skillDefine.CastTarget.toString() == TargetType[TargetType.FriendlyHero]) {
                    this.friendSelectedNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.friendFocusCircle as Node;
                    this.friendSelectedNode.active = true;
                    this.friendFocusNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.targetSelectedNode as Node;
                    this.friendFocusNode.active = true;
                    // this.friendSelectedNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.FriendSelected]) as Node;
                    this.friendDirNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.friendDir as Node;
                    this.friendDirNode.active = true;
                    this.friendDirNode.setPosition(0, 0, 0);
                    this.friendDirNode.setRotationFromEuler(-90, this.dirDegree, 0);
                    this.selectorVec3Temp.set(this.friendDirNode.scale.x, castRange, this.friendDirNode.scale.z );
                    this.friendDirNode.scale = this.selectorVec3Temp;
                    BattleManager.Instance.MyBattleItemNode.addChild(this.friendDirNode);

                    this.friendRangeSelectedNode = BattleManager.Instance.currentCharacter.EntityEffectMgr.friendTargetingCircle as Node;
                    this.friendRangeSelectedNode.setScale(1, 1, 1);
                    this.friendRangeSelectedNode.active = true;
                    this.friendRangeSelectedNode.setRotationFromEuler(-90, this.dirDegree, 0);
                    this.friendRangeSelectedNode.setPosition(selectedRangeNodePositionX, 0, selectedRangeNodePositionY);
                    BattleManager.Instance.MyBattleItemNode.addChild(this.friendRangeSelectedNode);
                }
                //显示取消技能按钮
                this.cancelCasting.node.active = true;
            }
            this.updateMaterialColor(this.startMoveVec2.x, this.startMoveVec2.y, true);
        }
    }

    /**
     * 技能控制按钮背景触摸移动
     * @param e 
     */
    private OnTouchMove(e) {
        if (!this.moveInFlag && !this.isControllingBulletTypeSkill) {
            return;
        }
        if (!this.isControlSkill) {
            return;
        }
        
        e.getUIStartLocation(this.touchTempVec2);   //开始移动点

        if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动无效
            return;
        }

        this.closeUiSkillDescPanel();

        if (!this.active || this.overlay.enabled && !this.isControllingBulletTypeSkill) {
            return;
        }
        //console.log('controlskill error - onTouchMOve');
        e.getUILocation(this.currentMoveVec2);   //当前移动点
        // this.currentMoveVec2.set(this.touchTempVec2.x, this.touchTempVec2.y);
        //控制按钮移动位置
        let len = MathUtil.GetDistance(this.startMoveVec2.x, this.startMoveVec2.y, this.currentMoveVec2.x, this.currentMoveVec2.y);
        // console.log('UISkillSlot OnTouchMove len='+len+'，startMoveVec2='+this.startMoveVec2+'，currentMoveVec2='+this.currentMoveVec2)
        if (len <= 8) {  //没有移动
            return;
        }

        let skillDefine = this.skill.getNewDefine();  //获取最新的技能定义
        // console.log(len+'==='+this.skillStartBgRadius)
        if (len <= this.skillStartBgRadius) {  //圆范围内
            this.skillMoveFont.node.setWorldPosition(this.currentMoveVec2.x, this.currentMoveVec2.y, 0);
        } else {  //圆范围外，求圆上点位置
            let xLen = this.currentMoveVec2.x - this.startMoveVec2.x;
            let yLen = this.currentMoveVec2.y - this.startMoveVec2.y;
            let yuanX = xLen / len * this.skillStartBgRadius;  //圆上x轴
            let yuanY = yLen / len * this.skillStartBgRadius;  //圆上y轴

            // console.log(this.currentMoveVec2, this.startMoveVec2)
            this.skillMoveFont.node.setPosition(yuanX, yuanY, 0);
        }
        let degree = MathUtil.GetAngle(this.currentMoveVec2.y - this.startMoveVec2.y, this.currentMoveVec2.x - this.startMoveVec2.x);
        if (BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue) {  //蓝队
            degree = -degree; 
        } else {
            degree = -degree;
        }
        this.dirDegree = BattleGlobal.AngleHandle(degree);
        console.log("UISkillSlot.OnTouchMove(): this.dirDegree = ", this.dirDegree);
        // this.dirDegree = Math.round(degree);

        // if (this.isControlBulletTypeSkill) {
        //     BattleData.frameHandle.opt = OptType.SkillRocker;
        //     BattleData.frameHandle.optValue1 = this.skill.Define.ID;
        //     BattleData.frameHandle.optValue2 = this.dirDegree;
        //     //console.log('controlskill error - skill-Define-ID in optvalue : ', BattleData.frameHandle.optValue1);
        //     // //console.log('controlskill error - dirDegree in optvalue2 : ', BattleData.frameHandle.optValue2);
        //     //console.log('controlskill error - angle error - uiskill slot optvalue2 :  ', BattleData.frameHandle.optValue2);

        //     return;
        // }
        //更新攻击范围
        if (this.selectedRangeNode || this.desCircleNode ) {   //选择范围、指定目标型圆圈
            let rockerSpeedVo = DataManager.Instance.rockerSpeeds[this.dirDegree];
            if (!rockerSpeedVo) {
              console.log('UISkillSlot OnTouchMove not rockerSpeedVo! dirDegree=' + (this.dirDegree))
              return;
            }
            let smallPos = this.skillMoveFont.node.position;

            // let yuanScaleX = smallPos.x / (this.skillStartBgRadius/* * 2*/);
            // let yuanScaleY = smallPos.y / (this.skillStartBgRadius/* * 2*/);
            
            let sqrDistance = MathUtil.sqrMagnitude2(smallPos.x, smallPos.y, 0, 0);
            let distance = Math.floor(Math.sqrt(sqrDistance));
            let scaleDis = distance / this.skillStartBgRadius;
            
            let castRange = skillDefine.CastRange;// * 2;  //释放范围
            if (this.selectedRangeNode) {  //选择范围y
                castRange -= skillDefine.AOERange;// * 2;
            }else {  //指定目标型
                castRange -= BattleGlobal.desCircleRadius;// * 2;
            }
            // let x = (BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue ? 1 : -1) * castRange * yuanScaleX;
            // let z = (BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue ? -1 : 1) * castRange * yuanScaleY;
            let x = -1 * castRange * rockerSpeedVo.x * 0.01 * scaleDis;
            let z = -1 * castRange * rockerSpeedVo.y * 0.01 * scaleDis;
            if(this.skill.Define.ExternalRadius) {
                x = -1 * (castRange + this.skill.Define.ExternalRadius - BattleGlobal.desCircleRadius*1.5) * rockerSpeedVo.x * 0.01 * scaleDis;
                z = -1 * (castRange + this.skill.Define.ExternalRadius - BattleGlobal.desCircleRadius*1.5) * rockerSpeedVo.y * 0.01 * scaleDis;
            }
            //相机旋转了90度，
            // let temp = x;
            // if (BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue) {  //蓝队
            //     x = z;
            //     z = -temp;
            // }else{
            //     x = -z;
            //     z = temp;
            // }
            
            if(this.selectedRangeNode){
                this.selectedRangeNode.setPosition(x, this.selectedRangeNode.position.y, z);
            }else{
                this.desCircleNode.setRotationFromEuler(-90, this.dirDegree, 0);
                this.desCircleNode.setPosition(x, this.desCircleNode.position.y, z);
            }
            // console.log('选择范围 x='+x+'，z='+z)
            // console.log('OnTouchMove selectedRangeNode pos', this.selectedRangeNode.position)
            // console.log((castRange*yuanScaleX) +'==='+ (castRange*yuanScaleY))
        } else if (this.straightLineNode) {  //直线
            this.straightLineNode.setRotationFromEuler(-90, this.dirDegree, 0);
        } else if (this.dirNode) {  //方向
            console.log("UISkillSlot.this.direDegree", this.dirDegree);
            this.dirNode.setRotationFromEuler(-90, this.dirDegree, 0);
        } else if (this.sectorNode) {  //扇形
            this.sectorNode.setRotationFromEuler(-90, this.dirDegree, 0);
        } else if(this.friendRangeSelectedNode) {
            let rockerSpeedVo = DataManager.Instance.rockerSpeeds[this.dirDegree];
            if (!rockerSpeedVo) {
              console.log('UISkillSlot OnTouchMove not rockerSpeedVo! dirDegree=' + (this.dirDegree))
              return;
            }
            let smallPos = this.skillMoveFont.node.position;
            let sqrDistance = MathUtil.sqrMagnitude2(smallPos.x, smallPos.y, 0, 0);
            let distance = Math.floor(Math.sqrt(sqrDistance));
            let scaleDis = distance / this.skillStartBgRadius;
            
            let castRange = skillDefine.CastRange;// * 2;  //释放范围
            let x = -1 * castRange * rockerSpeedVo.x * 0.01 * scaleDis;
            let z = -1 * castRange * rockerSpeedVo.y * 0.01 * scaleDis;
            this.friendRangeSelectedNode.setRotationFromEuler(-90, this.dirDegree, 0);
            this.friendRangeSelectedNode.setPosition(x, this.friendRangeSelectedNode.position.y, z);
        }
        if (this.desDirNode) {  //指定目标型
            this.desDirNode.setRotationFromEuler(-90, this.dirDegree, 0);
        }

        if (this.friendDirNode) {  //指定目标型
            this.friendDirNode.setRotationFromEuler(-90, this.dirDegree, 0);
        }
        this.updateMaterialColor(this.currentMoveVec2.x, this.currentMoveVec2.y);
    }

    /**
     * 技能按钮触摸结束
     */
    private OnTouchEnd(e) {
        this.closeUiSkillDescPanel();
        if (!this.isTouchStart) return;

        Util.btnTouchEndAni(this.node);

        e.getUIStartLocation(this.touchTempVec2);  
        if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动无效
            return;
        }

        if (!this.active || this.overlay.enabled) {
            return;
        }
        BattleGlobal.isTouchSkillBtnFlag = false;
        // console.log('OnTouchEnd')
        //移除控制按钮及背景
        this.skillStartBg.node.active = false;
        this.skillMoveFont.node.active = false;
        // this.cancelCasting.node.active = false;

        BattleManager.Instance.MyBattleItemNode.removeAllChildren();
        // Util.btnTouchEndAni(this.node);
        //暂停特效
        let this_ = this;
        setTimeout(function(){
            if(this_.normalEffectNode){
                this_.normalEffectNode.active = false;
            }
        }, 200)
 
        if (!this.moveInFlag) {
            return;
        }
        e.getUILocation(this.endMoveVec2);   //AAAAA


        this.moveInFlag = false;
        //console.log('controlskill error - set moveInFlag to false');


        let isCastSkill = false; //AAA AAAAA
        //点击结束
        if (this.isTouchStart) {
            this.isTouchStart = false;
            //判断是否点击结束
            let isCollideFlag = MathUtil.CollidePointAndCircle2(this.endMoveVec2.x, this.endMoveVec2.y, this.node.worldPosition.x, this.node.worldPosition.y, this.radius);
            if (isCollideFlag) {
                isCastSkill = true;
            }
        }

        //判断移动到技能取消按钮位置
        if (this.isControlSkill) {
            let isCollideFlag = MathUtil.CollidePointAndCircle2(this.endMoveVec2.x, this.endMoveVec2.y, this.cancelCasting.node.worldPosition.x, this.cancelCasting.node.worldPosition.y, this.cancelCastingRadius);
            if (isCollideFlag) {
                console.log('AAAA');
                isCastSkill = false;
            } else {
                isCastSkill = true;
            }
        }
        if (isCastSkill) {
            if(this.skill.isCancelCasting()){  //技能中断点击
                
            }else{
                this.CastSkill();
                if (this.skill.Define.againClickIsCancelCasting){
                    this.cancelCasting.node.active = true;
                }else{
                    this.cancelCasting.node.active = false;
                }

            }
        }else{
            this.cancelCasting.node.active = false;
        }
        if (this.skillTipNode) {
            this.skillTipNode.active = false;
            this.skillTipNode = null;
        }
        console.log("UISkillSlot.TouchEnd(): this.desDirNode = ", this.desDirNode);
        
        
        

        this.selectedRangeNode = null;
        this.straightLineNode = null;
        this.dirNode = null;
        this.sectorNode = null;
        
        this.desDirNode = null;
        this.desCircleNode = null;
        
        this.friendDirNode = null;
        this.friendRangeSelectedNode = null;
        this.removeFriendSelectedNode();
        this.friendSelectedNode = null;
        this.removeDesSelectedNode();
        this.desSelectedNode = null;
        this.targetSelectedNode = null;
        
        this.actionTime = this.skill.actionTime;
        
    }

    /**
     * 技能中断点击
     */
    public CancelCasting(){
        if (!this.skill) {
            console.warn('controlskill error - click cancel casting, skill is null, uiskillSlot type is : ', this.type);
            return;
        }
        //console.log('controlskill error - click casting success, uiskillSlot type is : ', this.type);


        if(this.skill.isCancelCasting()){  //技能中断点击
            this.CancelCastSkill();
            if(this.stopCastingEffectNode){
                this.stopCastingEffectNode.setPosition(this.node.position);
                this.stopCastingEffectNode.active = true;
                let this_ = this;
                setTimeout(function(){
                    this_.stopCastingEffectNode.active = false;
                }, 500);
            }
        }
        this.cancelCasting.node.active = false;
    }

    private index:number = 0;  //指定型技能指示器目标查找索引
    private index_:number = 0;  //指定型技能指示器目标查找索引
    private desCreatureEntityId:number = null; //Targeted skill entity ID
    private friendCreatureEntityId:number = null; //Targeted skill entity ID
    /**
     * 指定目标型指示器更新
     */
    private DesSelectedNodeUpdate(){

        this.index++;
        if(this.isTouchStart && this.index % 5 == 0){   //skill button clicking
            let skillDefine = this.skill.getNewDefine();
            this.SearchCreature(skillDefine);
        }
        
        if(this.selectedRangeNode) 
        {
            let material = this.selectedRangeNode.getComponent(MeshRenderer)?.getSharedMaterial(0);
            if (material) {
            if(this.searchCreatureArr.length > 0) {
                material.setProperty("mainColor", this.activeColor);
            } else {
                material.setProperty("mainColor", this.blueColor);
            }
            } else {
                console.error('get material failed, MeshRenderer component is in the child node');
        }
        }

        if(this.rangeBgNode) {
            let material = this.rangeBgNode.getComponent(MeshRenderer)?.getSharedMaterial(0);
            if (material) {
            if(this.searchCreatureArr.length > 0) {
                material.setProperty("mainColor", this.activeColor);
            } else {
                material.setProperty("mainColor", this.blueColor);
            }
            } else {
                console.error('get material failed, MeshRenderer component is in the child node');
        }
        }
        //Specified target skill highlight refresh
        if(this.desSelectedNode && this.targetSelectedNode){

            if(this.index % 2 != 0){  //Control execution frequency
                return;
            }
            let creatureArr = [];
            let searchCreatureArr = [];
            this.searchCreatureArr.map((element)=> {
                searchCreatureArr.push(element);
            });

            if(this.skill.Define.ExternalRadius) {
                searchCreatureArr = [];
                creatureArr = this._SearchCreature(this.skill.getNewDefine());
                console.log("UISkillSlot.DesSelectedNodeUpdate(): this.dirDegree = ", this.dirDegree);
                for(let key in creatureArr) {
                    searchCreatureArr.push(creatureArr[key]);
                }
            }
            console.log("UISkillSlot.DesSelectedNodeUpdate(): searchCreatureArr = ", searchCreatureArr)
            if(searchCreatureArr.length > 0){  //搜索到目标 
              let skillDefine = this.skill.getNewDefine();                                            
              let creatureTarget:Creature = null; //最近目标
              let minLen:number = -1; //最近目标距离
              for(let target of searchCreatureArr){
                let len = MathUtil.GetDistance(this.desCircleNode.worldPosition.x, this.desCircleNode.worldPosition.z, target.renderPosition.x, target.renderPosition.z)
                if(len <= skillDefine.CastRange *2 && (minLen == -1 || len < minLen)){ //释放半径中
                  creatureTarget = target;
                  minLen = len;
                }
              }

             

              if(creatureTarget){  //存在最近目标
                
                if(!this.desCreatureEntityId || this.desCreatureEntityId != creatureTarget.entityId){
                    this.desSelectedNode.parent = creatureTarget.node.parent;
                    this.targetSelectedNode.parent = creatureTarget.node.parent;
                }
                this.desCreatureEntityId = creatureTarget.entityId;
                
                
                // this.desSelectedNode.setWorldPosition(creatureTarget.renderPosition.x, creatureTarget.renderPosition.y, creatureTarget.renderPosition.z);
                // if(!this.desSelectedNode.parent){
                //   BattleManager.Instance.MyBattleItemNode.addChild(this.desSelectedNode);
                // }
                // if(!this.desSelectedNode.parent){
                //     creatureTarget.node.parent.addChild(this.desSelectedNode);
                //     creatureTarget.node.parent.addChild(this.targetSelectedNode);
                // }
              }else{  //不存在最近目标
                this.removeDesSelectedNode();
              }
            }else{  //不存在最近目标
                this.removeDesSelectedNode();
            }
        }

    }

    private FriendSelectedNodeupdate(){
        this.index_++;
        if(this.isTouchStart && this.index_ % 5 == 0){   //skill button clicking
            let skillDefine = this.skill.getNewDefine();
            this.SearchCreature(skillDefine);
        }
        //Specified target skill highlight refresh
        if(this.friendSelectedNode) {
            if(this.index_ % 2 != 0){  //Control execution frequency
                return;
            }
            let currentCharacter  = BattleManager.Instance.currentCharacter;
            let positionX = currentCharacter.logicPosition.x;
            let positionZ =  currentCharacter.logicPosition.z;
            let skillDefine = this.skill.getNewDefine();    
            let radius = skillDefine.CastRange;
            let blowsNum = skillDefine.BlowsNum || -1;
            let creatureArr = CreatureManager.Instance.FindUnitsInRange(positionX, positionZ, LogicRenderConvert.RenderToLogic_Value(radius), blowsNum, currentCharacter.teamType2 == 0? 1: 0, true, ShapeType.circle, undefined, undefined, undefined, true, 
            undefined, undefined, undefined, 1);
            if(creatureArr.length > 0){   
                
                let skillDefine = this.skill.getNewDefine();                                            
                let creatureTarget:Creature = null; 
                let minLen:number = -1; 
                for(let target of creatureArr){
                    let len = MathUtil.GetDistance(this.friendRangeSelectedNode.worldPosition.x, this.friendRangeSelectedNode.worldPosition.z, target.renderPosition.x, target.renderPosition.z)
                    if(len <= skillDefine.CastRange && (minLen == -1 || len < minLen)){ 
                    creatureTarget = target;
                    minLen = len;
                    }
                }
                if(creatureTarget.user && creatureTarget.user.nickname == BattleManager.Instance.currentCharacter.user.nickname) {
                }
              
                if(creatureTarget){  
                    if(!this.friendCreatureEntityId || this.friendCreatureEntityId != creatureTarget.entityId){
                        this.friendSelectedNode.parent = creatureTarget.node.parent;
                        this.friendFocusNode.parent = creatureTarget.node.parent;
                        this.friendFocusNode.active = true;
                    } 
                    this.friendCreatureEntityId = creatureTarget.entityId;
                } else{  
                    this.removeFriendSelectedNode();
                }
            }else{  
                this.removeFriendSelectedNode();
            }

        }

        
    }

    /**
     * 移除des选择器的节点
     */
    private removeDesSelectedNode(){
        if(this.desSelectedNode){
            this.desSelectedNode.removeFromParent();
        }
        if(this.targetSelectedNode){
            this.targetSelectedNode.removeFromParent();
        }
        this.desCreatureEntityId = null;
    }

    private removeFriendSelectedNode(){
        if(this.friendSelectedNode){
            this.friendSelectedNode.removeFromParent();
        }
        this.friendCreatureEntityId = null;
    }



    // Update is called once per frame
    update() {
        
        if (!this.skill){
            return;
        }
        // let dis = this.desCircleNode.worldPosition.y;
        // this.dotLine = BattleManager.Instance.currentCharacter.EntityEffectMgr.dotline as Node;
        // this.dotLine.setPosition(0, 0, 0);
        // this.dotLine.setRotationFromEuler(-90, this.dirDegree, 0);

        // this.selectorVec3Temp.set(this.desDirNode.scale.x, Math.abs(BattleManager.Instance.currentCharacter.node.worldPosition.y - dis), this.desDirNode.scale.z);   
        // this.dotLine.scale = this.selectorVec3Temp;
        // this.dotLine.active = true;

        // if(this.skill.actionTime > 0) {
            
        //     BattleManager.Instance.MyBattleItemNode.addChild(this.dotLine);
        // } else {
        //     BattleManager.Instance.MyBattleItemNode.removeChild(this.dotLine);
        // }


        if(BattleData.skillStartTime) {
            this.subsequentCount.string = 3 - BattleData.subsequentIndex + ""
        }
        // if(Date.now() - BattleData.skillStartTime > 10000 && this.skill.Define.ID == BattleData.lastSkillId) {
        //     console.log("this.skill", this.skill);
        //     this.skill.cd = this.skill.getRealCD();
        //     BattleData.skillStartTime = 0;
        // }
             
        //target-specific indicator update
        this.DesSelectedNodeUpdate();
        this.FriendSelectedNodeupdate();

        switch(this.skill.Define.Type.toString()) {
            case SkillType[SkillType.Normal] :
                this.updateNormalAttackBtn();
                break;

            case SkillType[SkillType.ZiDong] :
                break;

            case SkillType[SkillType.HuiCheng] :
                break;
            
            case SkillType[SkillType.Skill1] : 
            case SkillType[SkillType.Skill2] : 
            case SkillType[SkillType.Skill3] : 
            case SkillType[SkillType.Skill4] : 
                this.updateSkillBtn();
                break;
            default :
                console.error('skillType error on UISkillSlot, skillType : ', this.skill.Define.Type.toString());
        }

    }

    updateNormalAttackBtn() {
        // let skills = BattleManager.Instance.currentCharacter.SkillMgr.GetMainSkills();
        // for (let i = 0; i < skills.length; i++) {
        //     let skill = skills[i];
        //     if (skill.status == SkillStatus.WaitingClickAttackBtn) {
        //         this.lightningEffectNode.active = true;
        //         this.childSkillIdOnAttack = skill.Define.childAttackSkill;
        //         this.parentSkillIdOnAttack = skill.Define.ID;
        //         this.parentSkillContextLogicPosX = skill.context.logicPositionX;
        //         this.parentSkillContextLogicPosZ = skill.context.logicPositionZ;
        //         this.parentSkillContextDirDegree = skill.context.dirDegree;
        //     }
            
        // }
    }

    updateSkillBtn() {
        // update stack info
        
        // if (this.stackCountLabel) {
            if (this.skill.Define.IsStackType) {
                this.stackCountLabel.node.active = this.stackCountLabel.node.parent.active = true;
                this.stackCountLabel.string = this.skill.stackCount + '';
                if (this.skill.stackCount == this.skill.Define.MaxStackCount) {
                    this.stackIsFullNode.active = true;
                } else {
                    this.stackIsFullNode.active = false;
                }
            } else {
                this.stackCountLabel.node.active = this.stackCountLabel.node.parent.active = false;
                this.stackIsFullNode.active = false;
            }

            this.skillIsInControlNode.active = this.isControllingBulletTypeSkill;
        // }

        switch(this.skill.Status) {
            case SkillStatus.None :
                this.attackSkillLifeTimeProgress.enabled = this.skillActionProgress.enabled = false;
                // this.cancelCasting.node.active = false;

                if (this.skill.cd > 0) {
                    // if (!this.overlay.enabled) this.overlay.enabled = true;
                    // if (!this.cdText.enabled) this.cdText.enabled = true;
                    this.overlay.enabled = this.cdText.enabled = true;
                    this.overlay.fillRange = this.skill.cd / this.skill.getRealCD();
                    if (!this.isControllingBulletTypeSkill) {
                        // if (!this.cdText.enabled) this.cdText.enabled = true;
                        let cdSy = this.skill.cd / 1000;
                        this.cdText.string = (cdSy >= 1 ? (Math.ceil(cdSy)+ '') : cdSy.toFixed(1));
                    }
                } else {
                    BattleManager.Instance.MyBattleItemNode.removeChild(this.dotLine);
                    this.overlay.enabled = this.cdText.enabled = false;
                    
                    
                    // if (this.overlay.enabled) {
                    //     this.overlay.enabled = false;
                    //     // this.skillRechargeParticleNode.active = true;
                    // }
                    // if (this.cdText.enabled) this.cdText.enabled = false;
                }
                if(!BattleGlobal.isTouchSkillBtnFlag) this.cancelCasting.node.active = false;
                break;

            case SkillStatus.Casting :
                // this.overlay.enabled = true;
                // this.overlay.fillRange = 1;

                // this.cdText.enabled = false;
                // break;
            case SkillStatus.Running : 
                this.overlay.enabled = true;
                this.overlay.fillRange = 1;

                this.cdText.enabled = false;
                if (this.skill.Define.againClickIsCancelCasting) {
                    this.skillActionProgress.enabled = true;
                    this.skillActionProgress.node.active = this.skillActionProgress.enabled = true;
                    this.skillActionProgress.fillRange = -(this.skill.actionTime / this.skill.Define.ActionTime); 
                    this.cancelCasting.node.active = true;
                } else {
                    this.skillActionProgress.enabled = false;
                    this.skillActionProgress.node.active = this.skillActionProgress.enabled = false;
                    this.cancelCasting.node.active = false;
                }
                if (this.skill.Define.Bullet && this.skill.Define.ChildSkillIdOnAttack) {

                } else {
                    break;
                }
                // break;

            case SkillStatus.WaitingClickAttackBtn :
                this.attackSkillLifeTimeProgress.enabled = true;
                this.attackSkillLifeTimeProgress.fillRange = (this.skill.AttackSkillLifeTime / this.skill.Define.AttackSkillLifeTime);

                // this.overlay.enabled = true;
                // this.overlay.fillRange = 1;

                // this.cdText.enabled = false;
                break;

            default : 
                break;
        }

        // if(this.skill.isCancelCasting()){  //技能中断
        //     if(this.skillActionProgress){
        //       if(!BattleGlobal.isTouchSkillBtnFlag){           
        //         this.cancelCasting.node.active = true;
        //       }          
        //     }
        // }else{
        //     if(this.skillActionProgress){
        //       this.skillActionProgress.node.active = this.skillActionProgress.enabled = false;
        //       if(this.skill.Define.againClickIsCancelCasting && this.skill.actionTime <= 0 && !BattleGlobal.isTouchSkillBtnFlag){           
        //         this.cancelCasting.node.active = false;
        //       }
        //     }
        // }
        //     if (this.skill.cd > 0) {
        //         if (!this.overlay.enabled) this.overlay.enabled = true;
        //         if (!this.cdText.enabled) this.cdText.enabled = true;
    
        //         this.overlay.fillRange = this.skill.cd / this.skill.getRealCD();

        //         if (!this.isControllingBulletTypeSkill) {
        //             if (!this.cdText.enabled) this.cdText.enabled = true;
        //             let cdSy = this.skill.cd / 1000;
        //             this.cdText.string = (cdSy >= 1 ? (Math.ceil(cdSy)+ '') : cdSy.toFixed(1));
        //         }
        //     } else {
        //         BattleManager.Instance.MyBattleItemNode.removeChild(this.dotLine);
        //         if (this.overlay.enabled) {
        //             this.overlay.enabled = false;
        //             // this.skillRechargeParticleNode.active = true;
        //         }
        //         if (this.cdText.enabled) this.cdText.enabled = false;
        //     }
        // } 

        // if (this.skill.Status == SkillStatus.WaitingClickAttackBtn) {
        //     this.attackSkillLifeTimeProgress.active = true;
        //     this.attackSkillLifeTimeProgress.getComponent(Sprite).fillRange = -(this.skill.AttackSkillLifeTime / this.skill.Define.AttackSkillLifeTime);
        //     if (!this.overlay.enabled) this.overlay.enabled = true;
        //     this.overlay.fillRange = 1;
        // } else {
        //     this.attackSkillLifeTimeProgress.active = false;
        // }
    }

    /**
     * 释放技能
     */
    private CastSkill() {
        if (!this.skill.Define.Type?.toString()) {
            console.error('The type of casted skill in uiskillSlot is null, cancel cast');
            return;
        }
        let isCastedAttackSkill = false;
        let skillDefine = null;
        let skillType = this.skill.Define.Type.toString();
        switch(skillType) {
            case SkillType[SkillType.Normal] :
                if (this.lightningEffectNode.active == true) {
                    if (!BattleManager.Instance.currentCharacter.SkillMgr.ValidateSkillActionPlayEnd()) {
                        return;
                    }
                    isCastedAttackSkill = true;
                    let skillMap = DataManager.Instance.skills[BattleManager.Instance.currentCharacter.characterDefine.ID];
                    console.log('skill error attack skill type  pending skill id : ', this.childSkillIdOnAttack);
    
                    skillDefine = skillMap[this.childSkillIdOnAttack];
                    // console.log('skill error attack skill type  castedAttackSkillId skill id : ', skillDefine.ID);
                    // console.log('skill error attack skill type  attackSkillId skill id : ', this.attackSkillId);
                    // let skill = BattleManager.Instance.currentCharacter.SkillMgr.GetSkill(this.parentSkillIdOnAttack);
                    // if (skill) {
                    //     skill.RefreshCD();
                    // }
    
                    // this.lightningEffectNode.active = false;
                    BattleManager.Instance.currentCharacter.SetAnim(AniState.IsChangeMoveAni, false);
                } else {
                    skillDefine = this.skill.getNewDefine();
                }
                break;
            case SkillType[SkillType.HuiCheng] :
            case SkillType[SkillType.ZiDong] :
                skillDefine = this.skill.Define;

                break;

            default :       // skill1, skill2, skill3, skill4 type
                skillDefine = this.skill.Define;
                break;
        }
        // if (this.skill.Define.Type?.toString() == SkillType[SkillType.Normal]) {
        //     if (this.lightningEffectNode.active == true) {
        //         if (!BattleManager.Instance.currentCharacter.SkillMgr.ValidateSkillActionPlayEnd()) {
        //             return;
        //         }
        //         isCastedAttackSkill = true;
        //         let skillMap = DataManager.Instance.skills[BattleManager.Instance.currentCharacter.characterDefine.ID];
        //         console.log('skill error attack skill type  pending skill id : ', this.childSkillIdOnAttack);

        //         skillDefine = skillMap[this.childSkillIdOnAttack];
        //         // console.log('skill error attack skill type  castedAttackSkillId skill id : ', skillDefine.ID);
        //         // console.log('skill error attack skill type  attackSkillId skill id : ', this.attackSkillId);
        //         let skill = BattleManager.Instance.currentCharacter.SkillMgr.GetSkill(this.parentSkillIdOnAttack);
        //         if (skill) {
        //             skill.RefreshCD();
        //         }

        //         this.lightningEffectNode.active = false;
        //         BattleManager.Instance.currentCharacter.SetAnim(AniState.IsChangeMoveAni, false);
        //     } else {
        //         skillDefine = this.skill.getNewDefine();  // get attack2 & attack3 skill define
        //     }
        // }

        if (skillDefine.CastTarget.toString() == TargetType[TargetType.RangeTarget]) {  //范围目标
            if (this.searchCreatureArr.length < 1 && !this.skill.Define.isNoTargetCast) {  //目标小于1并且无目标不能释放
                return;
            }
            console.log('rotate error this.dirDegree in uiSkillSlot.ts - ', this.dirDegree);

            BattleData.frameHandle.optValue4 = Math.round(this.dirDegree);
        } else if (skillDefine.CastTarget.toString() == TargetType[TargetType.SelectedRange] && !isCastedAttackSkill) {  //选择范围
            let myBattleItemNodePos = BattleManager.Instance.MyBattleItemNode.worldPosition;           
            BattleData.frameHandle.optValue2 = LogicRenderConvert.RenderToLogic_Value(myBattleItemNodePos.x + this.selectedRangeNode.position.x);
            BattleData.frameHandle.optValue3 = LogicRenderConvert.RenderToLogic_Value(myBattleItemNodePos.z + this.selectedRangeNode.position.z);
            BattleData.frameHandle.optValue4 = Math.round(this.dirDegree);
            
        } else if (skillDefine.CastTarget.toString() == TargetType[TargetType.StraightLine] ||
            skillDefine.CastTarget.toString() == TargetType[TargetType.Dir] ||
            skillDefine.CastTarget.toString() == TargetType[TargetType.Sector]) { //直线、方向、扇形                
            BattleData.frameHandle.optValue4 = Math.round(this.dirDegree);
            console.log("UISkillSlot.CastSkill(): skillDefine.CastTarget.toString() = ", skillDefine.CastTarget.toString(), " this.dirDegree = ", this.dirDegree, " skillDefine = ", skillDefine);
        } else if (skillDefine.CastTarget.toString() == TargetType[TargetType.Des] && !isCastedAttackSkill) {  //指定目标型
            // if (!this.desCreatureEntityId && !this.skill.Define.isNoTargetCast) {  //目标不存在并且无目标不能释放
            if (!this.desCreatureEntityId && !this.skill.Define.IsSearchRangeOutsideTarget) {  //目标不存在并且无目标不能释放
                return;
            }
            console.log("UiSkillSlot.CastSkill(): desCreatureEntityId= ", this.desCreatureEntityId);           
            if(this.desCreatureEntityId){  //存在目标
              BattleData.frameHandle.optValue2 = this.desCreatureEntityId;
              BattleData.frameHandle.optValue3 = 0;
            } else{
              BattleData.frameHandle.optValue2 = LogicRenderConvert.RenderToLogic_Value(BattleManager.Instance.MyBattleItemNode.worldPosition.x + this.desCircleNode.position.x);
              BattleData.frameHandle.optValue3 = LogicRenderConvert.RenderToLogic_Value(BattleManager.Instance.MyBattleItemNode.worldPosition.z + this.desCircleNode.position.z);
            }
            BattleData.frameHandle.optValue4 = Math.round(this.dirDegree);
        } else if(skillDefine.CastTarget.toString() == TargetType[TargetType.FriendlyHero] && !isCastedAttackSkill) {
            // if (!this.friendCreatureEntityId && !this.skill.Define.IsSearchRangeOutsideTarget) {  //目标不存在并且无目标不能释放
            //     return;
            // } 

            if(this.friendCreatureEntityId){  //存在目标
              BattleData.frameHandle.optValue2 = this.friendCreatureEntityId;
              BattleData.frameHandle.optValue3 = 0;
            } else{
              BattleData.frameHandle.optValue2 = LogicRenderConvert.RenderToLogic_Value(BattleManager.Instance.MyBattleItemNode.worldPosition.x + this.friendRangeSelectedNode.position.x);
              BattleData.frameHandle.optValue3 = LogicRenderConvert.RenderToLogic_Value(BattleManager.Instance.MyBattleItemNode.worldPosition.z + this.friendRangeSelectedNode.position.z);
            }
            BattleData.frameHandle.optValue4 = Math.round(this.dirDegree);
        }   

        BattleData.frameHandle.opt = OptType.Skill;
        if (isCastedAttackSkill) {
            BattleData.frameHandle.optValue1 = skillDefine.ID;
            BattleData.frameHandle.optValue2 = this.parentSkillContextLogicPosX; 
            BattleData.frameHandle.optValue3 = this.parentSkillContextLogicPosZ;
            switch(skillDefine.CastTarget.toString()) {
                case TargetType[TargetType.Dir] :
                    break;

                case TargetType[TargetType.RangeTarget] :
                    BattleData.frameHandle.optValue4 = Math.round(this.dirDegree);
                    break;
                default:
                    let myHero = BattleManager.Instance.currentCharacter;
                    let angle = Math.round(MathUtil.GetAngle(myHero.logicPosition.z - this.parentSkillContextLogicPosZ, myHero.logicPosition.x - this.parentSkillContextLogicPosX));           
                    angle = BattleGlobal.AngleRangeHandle(angle);
                    this.dirDegree = angle;
                    BattleData.frameHandle.optValue4 = Math.round(this.dirDegree);
                    break;
            }
        } else {
            BattleData.frameHandle.optValue1 = this.skill.skillId;
        }
        
        // if (this.skillRechargeParticleNode) {
        //     this.skillRechargeParticleNode.active = true;
        //     setTimeout(() => {
        //         this.skillRechargeParticleNode.active = false;
        //     }, 300);
        // }
    }

    /**
     * 取消释放技能
     */
     private CancelCastSkill() {
        BattleData.frameHandle.opt = OptType.CancelSkill;
        BattleData.frameHandle.optValue1 = this.skill.skillId;
        //console.log('controlskill error - cancelCastSkillID : ', BattleData.frameHandle.optValue1);

        //added by vincent
        if(this.subsequentIndex !=3) {
            this.subsequentIndex ++;
        }
     }     


    public async SetSkill(value: Skill) {
        if(!value.Define.SegmentsNum || value.Define.SegmentsNum == 1){
            this.skill = value;
            //console.log('controlskill error - set skill in uiskillslot, uiskillSlot type is : ', this.type);

        }
        if (this.icon != null && this.skill.Define.Type.toString() != SkillType[SkillType.Normal]) {
            // console.log('SetSkill icon='+this.skill.Define.Icon)
            if(this.skill.Define.Icon){
                // this.icon.spriteFrame = LoadResUtil.getPictures(this.skill.Define.Icon);
                LoadResUtil.getSkillPicture(this.skill.Define.Icon, this.icon);
            }
            this.sketchText.string = this.skill.Define.Sketch;  //简述

            if(this.skill.Define.Type.toString() == SkillType[SkillType.ZiDong]){  //ai自动
                EventManager.Instance.addListener(EventType.OnAiZiDong, this.OnAiZiDong, this);
            }
            // added by vincent
            if (this.subsequentCount) {
                if( this.skill.Define.SkillInterval ) {
                    this.subsequentCount.node.active = true;
                    this.subsequentCount.string = this.skill.Define.SkillInterval.length + "";
                    this.subsequentIndex = this.skill.Define.SkillInterval.length;
                    this.skill.cd = this.skill.Define.SkillInterval[0];
                } else {
                    this.subsequentIndex = 0;
                    let name = this.skill.Define.Name;
                    this.subsequentCount.node.active = false;
                }
            }

            // if (this.stackCountLabel) {
            //     if (this.skill.Define.DefaultStackCount) {
            //         this.stackCountLabel.node.active = true;
            //         this.stackCountLabel.string = this.skill.Define.DefaultStackCount + '';
            //     } else {
            //         this.stackCountLabel.node.active = false;
            //     }
            // }
        } 

        if (this.skill.Define.IsControlBullet) {
            console.log('controlskill error add event listener on ControlBullet skill type uiSkillSlot');
            EventManager.Instance.addListener(EventType.OnControlBulletUpdate, this.OnControlBulletUpdate, this);
        }
    }

    /**
     * ai自动点击事件
     */
    private OnAiZiDong(param:any){
        let str = param[0];
        if(str == 'add'){
            this.icon.spriteFrame = this.iconSelected;
            // if(this.ziDongFontNode){
            //     this.ziDongFontNode.active = true;
            // }
        }else if(str == 'remove'){
            this.icon.spriteFrame = this.iconNormal;
            // if(this.ziDongFontNode){
            //     this.ziDongFontNode.active = false;
            // }
        }
    }

    // if skillLV is 0 than set gray on skillIcon
    public setSkillIconGray(isGrey : boolean) {
        this.active = true;
        this.icon.grayscale = isGrey;
    }

    private OnMyDeathUI(){        
        this.skillStartBg.node.active = false; 
        this.skillMoveFont.node.active = false;
        this.cancelCasting.node.active = false;
        this.closeUiSkillDescPanel();
    }

    onDestroy() {
        input.off(Input.EventType.TOUCH_START, this.OnTouchStart, this);
        input.off(Input.EventType.TOUCH_END, this.OnTouchEnd, this)
        input.off(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this)
        EventManager.Instance.removeAll(this);
    }
}