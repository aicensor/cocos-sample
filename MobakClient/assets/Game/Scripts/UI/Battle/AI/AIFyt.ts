import { instantiate, Vec3, Node, MeshRenderer, Color } from "cc";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { MathUtil } from "../../../Utils/MathUtil";
import { Creature } from "../Enities/Creature";
import { AniState } from "../enums/AniState";
import { SkillTipsType } from "../enums/SkillTipsType";
import { TeamType2 } from "../enums/TeamType2";
import { BattleManager } from "../Managers/BattleManager";
import { CreatureManager } from "../Managers/CreatureManager";
import { Skill } from "../Models/Skill";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { AIBase } from "./AIBase";
import { BattleData } from "../Utils/BattleData";
import { NetConfig } from "../../../Network/NetConfig";
import { DataManager } from "../../../Managers/DataManager";

/**    
 * ai防御塔
 */
export class AIFyt extends AIBase{
    public static readonly ID:string = "AIFyt";
    private huiLv:number = 8;   //空闲恢复生命率
    private rangeBgNode:Node;

    public isEnemyBotInRange : boolean = false;
    public isInProtectedTimeZone : boolean = false;

    constructor(creature:Creature){
        super(creature);
        let skill = this.owner.SkillMgr.getOneSkill();
        if(skill){
            this.castRange = skill.Define.CastRange;
        }
        this.createKuang(); //创建框
    }

    /**
     * 创建框
     */
    private createKuang(){
        this.rangeBgNode = instantiate(BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.RangeBg]) as Node);
        this.rangeBgNode.setPosition(0, 0, 0);
        let castRangeDiameter = this.castRange * 2;
        this.rangeBgNode.scale = new Vec3(castRangeDiameter, castRangeDiameter, castRangeDiameter);
        this.rangeBgNode.active = false;
        this.owner.node.parent.addChild(this.rangeBgNode);
    }
 
    public LogicUpdate(frameId: number) {
        super.LogicUpdate(frameId);
        if(this.owner.IsDeath){  //死亡
            return;
        }
        this.KuangControl(); //框控制

        // iro add
        if (this.IsEnemyBotInRange()) {
            if (this.IsInProtectedTimeZone()) {
                if (this.owner.attributes.HP.toNumber() < this.owner.attributes.MaxHP.toNumber() * 0.75) {
                    this.owner.isImmunity = true;
                } else {
                    this.owner.isImmunity = false;
                }
                // this.isInProtectedTimeZone = true;
            } else {
                this.owner.isImmunity = false;
                this.isInProtectedTimeZone = false;
            }
            this.isEnemyBotInRange = true;
        } else {
            this.isEnemyBotInRange = false;
            this.owner.isImmunity = true;
        }
        
        if(!this.owner.SkillMgr.ValidateSkillActionPlayEnd()){ //技能动作未播完
            return;
        }
        
        this.SearchTarget();  //查找目标



        if(this.aiState == Constant.AIState.idle){ //空闲
          this.IdleHandle(frameId);   //空闲处理
        }
    }

    private isOverProtectedTimeZone = false;
    public IsInProtectedTimeZone() {
        if (this.isOverProtectedTimeZone) return false;
        let battleTime = BattleData.newFrameId * NetConfig.frameTime / 1000;
        let protectedTimeDuration = DataManager.Instance.balanceDefine.FytProtectedTimeDuration;
        if (battleTime > protectedTimeDuration) {
            this.isOverProtectedTimeZone = true;
            return false;
        } else {
            return true;
        }
    }

    // iro add - check bot is in range
    public IsEnemyBotInRange() {
        if(this.owner.IsDeath){  //死亡
            return;
        }
        let targetTeamType2 = this.owner.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue;  //目标队伍类型
        let inRangeSkill:Skill = null;  //在技能释放范围中
        //遍历所有生物
        let creatureMap = CreatureManager.Instance.creatureMap;
        let creatureData = creatureMap.data;

        let isEnemyBotInRange = false;
        for (let entityId in creatureData) {
            let creature = creatureMap.get(entityId) as Creature;
            if (!creature.IsDeath && creature.teamType2 == targetTeamType2 && creature.characterDefine.Class == Constant.CharacterClass.Soldier) {  //未死亡是目标队伍类型
                let logicDis = Math.floor(MathUtil.GetDistance(this.owner.logicPosition.x, this.owner.logicPosition.z, creature.logicPosition.x, creature.logicPosition.z));
                inRangeSkill = this.owner.SkillMgr.isExistCastRangeInSkill(this.context, logicDis, creature);  
                if (inRangeSkill) {
                    isEnemyBotInRange = true;
                    break;
                }
            }
        }

        return isEnemyBotInRange;
    }

    /**
     * 框控制
     */
    private KuangControl(){
        if(!this.rangeBgNode){
          return;
        }
        let currentCharacter = BattleManager.Instance.currentCharacter;
        if(currentCharacter.teamType2 == this.owner.teamType2){    //同一队伍的
            return;
        }
        let dis = LogicRenderConvert.LogicToRender_Value(this.owner.Distance(currentCharacter));  //防御塔和我当前的距离
        if(dis > this.castRange + 2){  //防御塔范围外，框隐藏
            this.rangeBgNode.active = false;
        }else{
            if(dis <= this.castRange && this.target && this.target.entityId == currentCharacter.entityId){  //在防御塔攻击范围中并且被锁定，显示红框
                this.updateMaterialColor(this.redColor);
            }else{   //显示黄框
                this.updateMaterialColor(this.yellowColor);
            }
            this.rangeBgNode.active = true;
        }
    }
    
    private redColor: Color = new Color(255, 0, 0, 150);  //红色
    private yellowColor: Color = new Color(255, 255, 0, 150);  //黄色
     /**
     * 修改材质颜色
     * @param pointX 
     * @param pointY 
     */
    private updateMaterialColor(color:Color) {
      let material = this.rangeBgNode.getComponent(MeshRenderer)?.materials[0];
      if(material){
        material.setProperty('mainColor', color);
      }
    }

    
    /**
     * 空闲处理
     */
     private IdleHandle(frameId: number){
        //恢复玩家血量
        if(frameId % BattleGlobal.huiHpFrameNum == 0){
          //开始回血
          this.owner.attributes.RestoreHp(this.huiLv);
        }
    }


    /**
     * 寻找目标
     */
     public SearchTarget() {
        if(this.owner.IsDeath){  //死亡
            return;
        }
        let targetTeamType2 = this.owner.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue;  //目标队伍类型
        let minLogicDis: number;  //最小距离
        let targetCreature: Creature = null;   //目标生物
        let inRangeSkill:Skill = null;  //在技能释放范围中
        //遍历所有生物
        let creatureMap = CreatureManager.Instance.creatureMap;
        let creatureData = creatureMap.data;
        for (let entityId in creatureData) {
            let creature = creatureMap.get(entityId) as Creature;
            if (!creature.IsDeath && creature.teamType2 == targetTeamType2) {  //未死亡是目标队伍类型
                // if(creature.battleAttribute.StealthCount > 0){  //查找目标，已经隐身
                //     continue;
                // }
                let logicDis = Math.floor(MathUtil.GetDistance(this.owner.logicPosition.x, this.owner.logicPosition.z, creature.logicPosition.x, creature.logicPosition.z));
                if(this.target && creature.entityId == this.target.entityId){  //已存在目标
                    minLogicDis = logicDis;
                    targetCreature = creature;
                    break;
                }else if (!minLogicDis || logicDis < minLogicDis) {
                    minLogicDis = logicDis;
                    targetCreature = creature;
                }
            }
        }
        if(targetCreature && minLogicDis){  //根据最近目标的距离，查找技能
            inRangeSkill = this.owner.SkillMgr.isExistCastRangeInSkill(this.context, minLogicDis, targetCreature);  
        }
        this.targetLogicDis = minLogicDis;
        if(targetCreature && inRangeSkill){  //在寻敌范围中, 存在可用技能
            this.SetTarget(targetCreature, inRangeSkill);
            //设置为战斗状态
            this.aiState = Constant.AIState.fight;  
        }else{
            //设置为空闲状态
            this.target = null;
            this.aiState = Constant.AIState.idle;
            if(this.owner.SkillMgr.Skills.length > 0) {
                this.owner.SkillMgr.Skills[0].lastHitCharacterEntityId = -1;
                this.owner.SkillMgr.Skills[0].continuousHitTimes = 0;
            }
            
        }
    }

    /**
     * 死亡
     * @param caster 
     */
     public DoDeath(caster: Creature) {
        super.DoDeath(caster);
        if(this.rangeBgNode){  //死亡则隐藏框
            this.rangeBgNode.active = false;
            return;
        }
     } 

}