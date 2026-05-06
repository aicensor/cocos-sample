import { CharacterDefine } from "../Data/CharacterDefine";
import { ItemDefine } from "../Data/ItemDefine";
import { ShopDefine } from "../Data/ShopDefine";
import { ShopItemDefine } from "../Data/ShopItemDefine";
import { GameConfig } from "../Data/GameConfig";
import { AddAttrDefine } from "../Data/AddAttrDefine";
import { RockerSpeedVo } from "../Vo/RockerSpeedVo";
import { SkillDefine } from "../Data/SkillDefine";
import { SpawnRuleDefine } from "../Data/SpawnRuleDefine";
import { BuffDefine } from "../Data/BuffDefine";
import { SettlementRewardsDefine } from "../Data/SettlementRewardsDefine";
import { native, sys, TextAsset } from "cc";
import { LoadResUtil } from "../../../Scripts/Utils/LoadResUtil";
import { UserAvatarDefine } from "../Data/UserAvatar";
import { GameHelpDefine } from "../Data/GameHelpDefine";
// import { RoomCoin, RoomCoinDefine } from "../Data/RoomCoinDefine";
import { Constant } from "../../../Scripts/Utils/Constant";
import { BattleItemDefine } from "../Data/BattleItemDefine";
import { BalanceDefine } from "../Data/BalanceDefine";

export class DataManager {

  public static Instance: DataManager = new DataManager();

  private DataPath: string = 'Data/';
  public characters: { [key: number]: CharacterDefine; } = null as unknown as { [key: number]: CharacterDefine; };
  public items: { [key: number]: ItemDefine; } = null as unknown as { [key: number]: ItemDefine; };
  public battleItems: { [key: number]: BattleItemDefine; } = null as unknown as { [key: number]: BattleItemDefine; };
  public shops: { [key: number]: ShopDefine; } = null as unknown as { [key: number]: ShopDefine; };
  public shopItems: { [key: number]: { [key: number]: ShopItemDefine; }; } = null as unknown as { [key: number]: { [key: number]: ShopItemDefine; }; };
  public gameConfig: GameConfig = null as unknown as GameConfig;
  public balanceDefine: BalanceDefine = null as unknown as BalanceDefine;
  public addAttrs: { [key: number]: AddAttrDefine; } = null as unknown as { [key: number]: AddAttrDefine; };
  // public rockerSpeeds: { [key: number]: RockerSpeedVo; }={}; 
  public rockerSpeeds = new Array<RockerSpeedVo>();
  public skills: { [key: number]: { [key: number]: SkillDefine; }; } = null;
  public spawnRules: { [key: number]: SpawnRuleDefine; } = null;
  public buffs: { [key: number]: BuffDefine; } = null;
  public settlementRewardss: { [key: number]: SettlementRewardsDefine; } = null;

  public uAvatars: { [key: number]: UserAvatarDefine; } = null as unknown as { [key: number]: UserAvatarDefine; };

  public gameHelp: { [key: number]: GameHelpDefine; } = null as unknown as { [key: number]: GameHelpDefine; };

  // public roomCoins: { [key: number]: RoomCoinDefine; } = null as unknown as { [key: number]: RoomCoinDefine; };


  public async Load() {
    // //console.log('DataManager Load json')
    // Blocked by kky1106
    this.characters = JSON.parse(LoadResUtil.getAsset("Game", "Data/CharacterDefine")); 
    this.shopItems = JSON.parse(LoadResUtil.getAsset("Game", "Data/ShopItemDefine"));
    this.skills = JSON.parse(LoadResUtil.getAsset("Game", "Data/SkillDefine"));
    this.buffs = JSON.parse(LoadResUtil.getAsset("Game", "Data/BuffDefine"));
    this.settlementRewardss = JSON.parse(LoadResUtil.getAsset("Game", "Data/SettlementRewardsDefine"));
    this.items = JSON.parse(LoadResUtil.getAsset("Game", "Data/ItemDefine"));
    this.battleItems = JSON.parse(LoadResUtil.getAsset("Game", "Data/BattleItemDefine"));
    this.shops = JSON.parse(LoadResUtil.getAsset("Game", "Data/ShopDefine"));
    this.gameConfig = JSON.parse(LoadResUtil.getAsset("Game", "Data/GameConfig"));
    this.balanceDefine = JSON.parse(LoadResUtil.getAsset("Game", "Data/BalanceDefine"));
    this.addAttrs = JSON.parse(LoadResUtil.getAsset("Game", "Data/AddAttrDefine"));
    this.spawnRules = JSON.parse(LoadResUtil.getAsset("Game", "Data/SpawnRuleDefine"));
    // ---end

    // Added by kky1106
    // this.characters = JSON.parse(await this.loadDefineData("CharacterDefine")); 
    // this.shopItems = JSON.parse(await this.loadDefineData("ShopItemDefine"));
    // this.skills = JSON.parse(await this.loadDefineData("SkillDefine"));
    // this.buffs = JSON.parse(await this.loadDefineData("BuffDefine"));
    // this.settlementRewardss = JSON.parse(await this.loadDefineData("SettlementRewardsDefine"));
    // this.items = JSON.parse(await this.loadDefineData("ItemDefine"));
    // this.battleItems = JSON.parse(await this.loadDefineData("BattleItemDefine"));
    // this.shops = JSON.parse(await this.loadDefineData("ShopDefine"));
    // this.gameConfig = JSON.parse(await this.loadDefineData("GameConfig"));
    // this.balanceDefine = JSON.parse(await this.loadDefineData("BalanceDefine"));
    // this.addAttrs = JSON.parse(await this.loadDefineData("AddAttrDefine"));
    // this.spawnRules = JSON.parse(await this.loadDefineData("SpawnRuleDefine"));
    // ---end

    //解析摇杆数据  
    this.rockerSpeeds = [];
    let rockerSpeedStr = LoadResUtil.getAsset("Game", "Data/RockerSpeed") as TextAsset;
    let rockerSpeedArr = rockerSpeedStr.text.split('\n');
    for (let i = 0; i < rockerSpeedArr.length; i++) {
      let str = rockerSpeedArr[i];
      if (!str) {
        continue;
      }
      let arr = str.split(',');
      let rockerSpeedVo = new RockerSpeedVo(Number(arr[1]), Number(arr[2]));
      this.rockerSpeeds.push(rockerSpeedVo);
    }
  }

  async loadDefineData(fileName: string) : Promise<string>{
    if(sys.platform == Constant.ANDROID){
      let result = native.reflection.callStaticMethod("com/cocos/game/AppActivity", "readFile", "(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;", "define", fileName);
      //console.log("===loadDefineData===" + result);
      return result;
    }else{
        return sys.localStorage.getItem(fileName);
    }
  }
}