import { TeamType2 } from "../enums/TeamType2";
import { instantiate, Node, TypeScript } from "cc";
import { DataManager } from "../../../Managers/DataManager";
import { CreatureManager } from "./CreatureManager";
import { User } from "../../../Models/User";
import { BattleManager } from "./BattleManager";
import { Creature } from "../Enities/Creature";
import { CreatureType } from "../enums/CreatureType";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { BattleMode } from "../enums/BattleMode";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { UIWorldElementManager } from "../UIWorldElementManager";
import { PopupType } from "../enums/PopupType";
import { Constant } from "../../../../../Scripts/Utils/Constant";

/**
 * 角色管理器
 */
export class CharacterManager{

    public static Instance:CharacterManager=new CharacterManager(); 

    public characterList:Array<Creature>=[];

     /**
     * 添加角色
     * @param Creature
     */
    public AddCharacter(character:Creature){
        this.characterList.push(character);
    }

    /**
     * 清空
     */
    public Clear(){
        this.characterList=[];
    }


    public noRobotCount:number = 0;  //非机器人数量
    /**
     * 创建角色
     */ 
    public CreateCharacter(teamType2:TeamType2){
      console.log("---vincent---", "CreateCharacter", "---01/07/2026---");
        let teamArr= TeamType2.Blue==teamType2 ? BattleManager.Instance.MyTeam : BattleManager.Instance.EnemyTeam;
        let roomUsers= TeamType2.Blue==teamType2 ? User.Instance.room.my : User.Instance.room.enemy;
        BattleGlobal.teamCount = roomUsers.length;  //团队人数

        for(let i = 0; i < teamArr.length; i++){
           let characterNode=teamArr[i] as Node;
           if(!roomUsers[i]){
             return;
           }
          //  let cId=roomUsers[i].cCharacterId;
           let user = roomUsers[i].user;
          //  let cId = user.character.cid;
           let cId = roomUsers[i].cCharacterId;
           if(!user.isRobot){  //非机器人
             this.noRobotCount++;
           }
           let characterDefine = DataManager.Instance.characters[cId];

           let resource=characterDefine.Resource;
          //  console.log('cId='+cId+',resource='+resource)          
          
           //创建角色
           let character=BattleGlobal.CreateCreature(characterDefine, teamType2, CreatureType.Character, undefined, characterNode, user); 
           if(i == 2){  //下路
             character.aiRoadType = Constant.AIRoadType.down;
           }          
           //为角色添加竞技道具
           character.AddSportsItems(roomUsers[i].sportsItems);
           //设置角色复活币
            let resuCoinItems = roomUsers[i].resuCoinItems;
            let resuCoinCount = 0;
            if(resuCoinItems && resuCoinItems.length > 0){
              for(let nItem of resuCoinItems){
                resuCoinCount += nItem.count;
              }
            }
            character.resuCoinCount = resuCoinCount;
            character.resuCoinUseCount = 0;  //复活币使用数量          
           //当前角色
          if(BattleGlobal.battleMode == BattleMode.Battle){    //对局模式
            if(User.Instance.user.id == character.user.id){  
              BattleManager.Instance.currentCharacter=character;
            }
            if (Constant.IsTestHeroMode && character.teamType2 == TeamType2.Red) {
              console.log('set enemy test character, character name : ', character.characterDefine.Name);
              BattleManager.Instance.enemyCharacter = character;
            }
          }else if(BattleGlobal.battleMode == BattleMode.Live){    //观看直播模式
            console.log("===create creature===" + BattleGlobal.targetLiveUserId + " : " + character.user.id)
            if(BattleGlobal.targetLiveUserId == character.user.id){  
                BattleManager.Instance.currentCharacter=character;
            }
          }
        }
     }

     /**
      * 查询玩家
      * @param userId 用户id
      */
     public queryCharacter(userId:number):Creature{
       for(let i = 0; i < this.characterList.length; i++){
         let character = this.characterList[i];
         if(character.user && character.user.id == userId){
           return character;
         }
       }
       return null;
     }

     /**
      * 根据队伍查询玩家
      * @param userId 用户id
      */
     public queryCharacterByTeamType2(teamType2:TeamType2):Array<Creature>{
       let characterList2:Array<Creature> = [];
      for(let i = 0; i < this.characterList.length; i++){
        let character = this.characterList[i];
        if(character.teamType2 == teamType2){
          characterList2.push(character);
        }
      }
      return characterList2;
    }

    /**
      * 校验队伍全死亡
      */
    public validateTemyAllDeath(teamType2:TeamType2):boolean{    
      let deathCount:number = 0;
     for(let i = 0; i < this.characterList.length; i++){
       let character = this.characterList[i];
       if(character.teamType2 == teamType2 && character.IsDeath){
         deathCount++;
         if(deathCount >= BattleGlobal.teamCount){
           return true;
         }
       }
     }
     return false;
   }

   /**
      * 获取英雄同屏范围英雄数量
      */
   public getSameScreenHeroCount(creature:Creature):number{    
    let count:number = 0;
    if(!creature){
      return count;
    }
   for(let i = 0; i < this.characterList.length; i++){
     let character = this.characterList[i];
     let logicDis = creature.Distance(character);  
     if(logicDis < LogicRenderConvert.RenderToLogic_Value(BattleGlobal.sameScreenRangeRadius)){
       count++;       
     }
   }
   return count;
 }

     /**
     * 队伍英雄出生地回血
     */
    public birthPlaceWindHp(frameId: number, teamType2:TeamType2){
      //获取队伍出生地粒子特效
      let birthPlaceEffectsNode:Node = null;
      if(teamType2 == TeamType2.Blue){
          birthPlaceEffectsNode = BattleManager.Instance.BlueBirthPlaceEffectsNode;
      }else if(teamType2 == TeamType2.Red){
          birthPlaceEffectsNode = BattleManager.Instance.RedBirthPlaceEffectsNode;
      }
      if(!birthPlaceEffectsNode){
          return;
      }
      let isExeistNeedWindHpCharacter:boolean = false;  //是否存在需要回血的英雄
      for(let i = 0; i < this.characterList.length; i++){
        let character = this.characterList[i];
        if(character.teamType2 == teamType2) {             
              let positionX = LogicRenderConvert.RenderToLogic_Value(birthPlaceEffectsNode.worldPosition.x);
              let positionZ = LogicRenderConvert.RenderToLogic_Value(birthPlaceEffectsNode.worldPosition.z);
              let dis = character.Distance3(positionX, positionZ);  
              
              if(dis < LogicRenderConvert.RenderToLogic_Value(BattleGlobal.birthPlaceEffectsDiameter / 2)){  //在复活地中
                if(character.user.id == User.Instance.user.id){ //是自己
                  BattleGlobal.isHpBloodSpring = true;
                }
                  if(character.attributes.HP.lt(character.attributes.MaxHP)){   //需要回血
                      isExeistNeedWindHpCharacter = true; 
                      if(character.startBirthPlaceNeedWindHpFrameId == -1){
                        character.startBirthPlaceNeedWindHpFrameId = frameId + BattleGlobal.birthPlaceWindHpFrameCount;                        
                        continue
                      }
                      if(character.startBirthPlaceNeedWindHpFrameId == frameId){  //回血处理      
                        character.startBirthPlaceNeedWindHpFrameId += BattleGlobal.birthPlaceWindHpFrameCount;
                        let restoreHp = character.attributes.RestoreHpByPercent(BattleGlobal.birthPlaceWindHpPercent);
                        if(character.user.id == User.Instance.user.id){
                          UIWorldElementManager.Instance.ShowPopupText(PopupType.Heal, character, '+' + restoreHp.toFixed(0));
                        }
                      }
                  }else{
                    character.startBirthPlaceNeedWindHpFrameId = -1;
                  }
              }else{
                character.startBirthPlaceNeedWindHpFrameId = -1;
                if(character.user.id == User.Instance.user.id){ //是自己
                  BattleGlobal.isHpBloodSpring = false;
                }
              }             
        }
      }
        birthPlaceEffectsNode.active = isExeistNeedWindHpCharacter;   //存在回血英雄，显示恢复生命粒子
    }
}