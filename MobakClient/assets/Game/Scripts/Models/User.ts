import { sys } from 'cc';
import { Constant } from '../../../Scripts/Utils/Constant';
import proto from '../../Proto/proto.js';
import { EventManager } from '../UI/Common/Event/EventManager';
import { EventType } from '../UI/Common/Event/EventType';

export class User {
   public static Instance: User = new User();

   public user: proto.Message.NUser = null as unknown as proto.Message.NUser;
   public room: proto.Message.INRoom = null;  //房间

   public rewardFreeCoinList: number[] = []; //领取金币次数
   public signInDays: number[] = []; //所有签到天数

   public drawIndexList: number[] = []; //抽奖下标数组
   public rankList: Array<proto.Message.NUserRankVo> = [];
   public taskInfo: proto.Message.GetTaskInfoResponse = null;
   public showBannerAD:boolean = false; //是否展示banner插图广告
  

   public ownAvatarStr: string = "";
   public ownNicknameStr: string = "";

   //====AAAAA AAA AAA===//
   public mMaxLoginDays: number = 7;
   public mFirstLoginDayReward = 300;
   public mLoginRewardIncrement = 10;
   public loginDays:number;//AAAAAA    
   public birthDayReward:number = -1 as unknown as number;
   public holidayReward: number = -1 as unknown as number;
   public alreadyGetTodayReward: boolean = false as unknown as boolean;   
   // ---end
   
   //===Avatar@NickAA AAA===//
   public mAllAvatarList: any;
   public mAllNickList: any;
   public mUsername: string;
   // ---end

   // Added by kky1106
   public mLoginUsers: number;

   // Added by iro
   public mTimeDifference: number;

   public allReceived: boolean = false; // this state refers the status that user doesn't receive the task reward

   public Init(){
      //console.log("===User Init===");

      this.mAllAvatarList = sys.localStorage.getItem("avatar_list");
      if(this.mAllAvatarList == null)this.mAllAvatarList = [];
      else this.mAllAvatarList = JSON.parse(this.mAllAvatarList);

      this.mAllNickList = sys.localStorage.getItem("nick_list");
      if(this.mAllNickList == null)this.mAllNickList = [];
      else this.mAllNickList = JSON.parse(this.mAllNickList);
   }

   /**
    * 更改金币
    * @param coin 金币 
    */
   public UpdateCoin(coinDelta: any): void {
      this.user.coin = coinDelta;
      EventManager.Instance.dispatch(EventType.UserCoinChange, this.user.coin);
   }

   public UpdateDiamond(diamond: any): void {
      this.user.diamond = diamond;
      EventManager.Instance.dispatch(EventType.UserDiamondChange, this.user.coin);
   }

   /**
   * 更改复活币广告使用次数
   */
    public UpdateResuCoinUseCount(delta: any): void {
      this.user.resuCoinUseCount = delta;
      EventManager.Instance.dispatch(EventType.ResuCoinGetChange, this.user.resuCoinUseCount);
   }

   /**
   * 更改体力广告使用次数
   */
    public UpdateTiLiUseCount(delta: any): void {
      this.user.tiLiUseCount = delta;
      EventManager.Instance.dispatch(EventType.TiLiGetChange, this.user.tiLiUseCount);
   }

   /**
   * 更改当前体力
   */
    public UpdateTiLi(delta: any): void {
      this.user.tiLi = delta;
      EventManager.Instance.dispatch(EventType.TiLiChange, this.user.tiLi);
   }
   

   /**
   * 更改今日双倍获取战斗奖励使用次数
   */
    public UpdateDoubleRewardUseCount(delta: any): void {
      this.user.doubleRewardUseCount = delta;
      EventManager.Instance.dispatch(EventType.DoubleRewardUseChange, this.user.doubleRewardUseCount);
   }

   /**
    * 更改经验
    */
   public UpdateBattleExp(exp: any): void {
      //console.log('UpdateExp exp=' + exp)
      // this.user.character.exp = exp;
      this.user.userBattleExp = exp;
      EventManager.Instance.dispatch(EventType.UserBattleExpChange, exp);
      // EventManager.Instance.dispatch(EventType.CharacterExpChange, exp);
   }

   /**
    * 更改升级经验
    */
   public UpdateBattleLvUpExp(levelUpExp: any): void {
      //console.log('UpdateLevelUpExp exp=' + levelUpExp)
      // this.user.character.levelExp = levelUpExp;
      this.user.userBattleLvExp = levelUpExp;
      EventManager.Instance.dispatch(EventType.UserBattleLevelChange, levelUpExp);
      // EventManager.Instance.dispatch(EventType.CharacterExpChange, levelUpExp);
   }
   
   /**
    * 升级等级
    */
   public UpdateBattleLv(levelDelta: any): void {
      // this.user.character.level = levelDelta;
      this.user.userBattleLv = levelDelta;
      //console.log('UpdateLevelUpExp LevelUp=' + this.user.character.level)
      EventManager.Instance.dispatch(EventType.UserBattleExpChange, levelDelta);
   }

   public UpdateCharacterExp(param: any): void {

   }

   public UpdateCharacterLv(param: any): void {

   }

   public UpdateCharacterLvUpExp(param: any): void {

   }
   /**
    * 修改已选角色属性
    * @param itemType 类型
    * @param spot 属性点
    */
   public UpdateAttrPromote(itemType: number, spot: number, attrValue: number, cPower:number) {
      let character = this.user.character;
      if (itemType == Constant.ItemType.ATTSTONE) {
         character.attSpot = spot;
         character.att = attrValue;
      } else if (itemType == Constant.ItemType.DEFSTONE) {
         character.defSpot = spot;
         character.def = attrValue;
      } else if (itemType == Constant.ItemType.HPSTONE) {
         character.hpSpot = spot;
         character.hp = attrValue;
      } else if (itemType == Constant.ItemType.CRISTONE) {
         character.criSpot = spot;
         character.cri = attrValue;
      } else if (itemType == Constant.ItemType.RESUSTONE) {
         character.resuSpot = spot;
         character.resu = attrValue;
      } else if (itemType == Constant.ItemType.SPEEDSTONE) {
         character.speedSpot = spot;
         character.speed = attrValue;
      } else if (itemType == Constant.ItemType.CDSTONE) {
         character.cdSpot = spot;
         character.cd = attrValue;
      } else if (itemType == Constant.ItemType.HUIHPSTONE) {
         character.huiHpSpot = spot;
         character.huiHp = attrValue;
      }

      if(cPower > 0){
         character.cPower = cPower;
      }
   }

   public getAvatarName(id: number){
      for(let i = 0; i < this.mAllAvatarList.length; i++){
         if(this.mAllAvatarList[i].id == id)return this.mAllAvatarList[i].name;
      }
      return "avatar_male";
   }

   public getNickname(id: number){
      for(let i = 0; i < this.mAllNickList.length; i++){
         if(this.mAllNickList[i].id == id)return this.mAllNickList[i].name;
      }
      return "";
   }

   
   public getServerTime(localTime: any) {
      return localTime + this.mTimeDifference;
  }

  public updateAlreadyGetDayRewardState(state : any) {
   this.alreadyGetTodayReward = state;
  }
}