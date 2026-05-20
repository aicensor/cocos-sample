import { Node, ParticleSystem, Color, animation, SkinnedMeshRenderer, Material, instantiate, Vec3, Vec2 } from "cc";
import { Creature } from "../Enities/Creature";
import { BattleMode } from "../enums/BattleMode";
import { DataManager } from "../../../Managers/DataManager";
import { User } from "../../../Models/User";
import proto from '../../../../Proto/proto.js';
import { BattleService } from "../../../Services/BattleService";
import { Util } from "../../../Utils/Util";
import { TeamType2 } from "../enums/TeamType2";
import { UserInfoVo } from "../../../Vo/UserInfoVo";
import { UserInfoVo2 } from "../../../Vo/UserInfoVo2";
import { TeamInfoVo } from "../../../Vo/TeamInfoVo";
import { CharacterManager } from "../Managers/CharacterManager";
import { MathUtil } from "../../../Utils/MathUtil";
import { Decimal } from "decimal.js";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { BattleManager } from "../Managers/BattleManager";
import { AniState } from "../enums/AniState";
import { CharacterDefine } from "../../../Data/CharacterDefine";
import { CreatureType } from "../enums/CreatureType";
import { CreatureManager } from "../Managers/CreatureManager";
import { PoolManager } from "../../../Managers/PoolManager";
import { UIBattle } from "../UIBattle";
import { UIWorldElementManager } from "../UIWorldElementManager";
import { OptType } from "../enums/OptType";
import { BattleData } from "./BattleData";
import { LocalStorageUtil } from "../../../Utils/LocalStorageUtil";
import { Skill } from "../Models/Skill";
import { BattleSoundTipsManager } from "../Managers/BattleSoundTipsManager";
import { ChatManager } from "../../../Managers/ChatManager";
import { DateUtil } from "../../../Utils/DateUtil";
import { NetConfig } from "../../../Network/NetConfig";
import { Attributes } from "../Attribute/Attributes";
import { SoundDefine } from "../../../../../Scripts/Sound/SoundDefine";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { HashMap } from "../../../../../Scripts/Utils/HashMap";
import { LoadResUtil } from "../../../../../Scripts/Utils/LoadResUtil";
import { sys } from 'cc';


/**
 * 对战变量
 */
export class BattleGlobal {

  //需要状态记录的一些属性
  public static blueGameIsVictory: boolean = false; //蓝队游戏是否胜利
  public static isGameEndFlag: boolean = false; //游戏是否结束
  private static blueScore: number = 0;   //蓝队成绩
  private static redScore: number = 0;   //红队成绩


  public static battleMode: BattleMode;  //对局模式
  public static skillTipsMap = new HashMap();  //技能提示模型 key：技能提示类型名称字符串   value：技能模型
  public static shadowsMap = new HashMap();  //阴影node
  public static targetLiveUserId: number;  //目标直播用户id
  public static isExistBattleFlag: boolean = false;   //是否存在对局

  public static logStr: string = '';
  public static teamCount: number = 0;  //团队人数
  public static accountExpQuota: number = 0;  //游戏结束结算经验配额
  public static battleRecordData: Array<any> = [];  //对局数据
  public static myColor = '#00FF00';  //自己颜色
  public static friendColor = '#005AFA';  //友队颜色
  public static enemyColor = '#FF3636';  //敌队颜色

  public static myColor2 = new Color().fromHEX(BattleGlobal.myColor);  //自己颜色
  public static friendColor2 = new Color().fromHEX(BattleGlobal.friendColor);  //友队颜色
  public static enemyColor2 = new Color().fromHEX(BattleGlobal.enemyColor);  //敌队颜色

  public static cameraOffsetAngle: number = 0;  //相机偏移角度

  public static cameraXDiff: number = 0;
  public static cameraYDiff: number = 0;
  public static cameraZDiff: number = 0;
  public static cameraXAngleDiff: number = 0;
  public static cameraYAngleDiff: number = 0;
  public static cameraZAngleDiff: number = 0;
  public static cameraFov: number = 40;

  //Global battle effects
  public static birthPlaceEffectsName: string = 'EFX_HealField';   //出生地特效名称
  public static resuPlaceEffectsName: string = 'EFX_ActivateLife';   //复活特效名称
  public static shanbiName: string = 'shanbi';   //闪避特效名称
  public static jiasuName: string = 'runSmoke';   //加速特效名称
  public static jiansuName: string = 'jiansu';   //减速特效名称
  public static cureName: string = 'cure';   //治疗特效名称
  public static yunName: string = 'yun';   //stun effect
  public static frozenName: string = 'frozen';   //冰冻特效名称
  public static huichengName: string = 'huicheng';   //回城特效名称
  public static runSmokeName: string = 'runSmoke';   //移动特效名称
  public static huoName: string = 'huo';   //燃烧特效名称
  public static silence: string = 'silence';   //燃烧特效名称
  public static invincible: string = 'invincible';   //燃烧特效名称


  public static birthPlaceEffectsDiameter: number = 7;  //character spawn position Diameter modified by musa
  public static birthPlaceWindHpFrameCount: number = MathUtil.millisecondToFrame(450); //出生地回血帧数
  public static birthPlaceWindHpPercent: Decimal = new Decimal(10); //出生地回血百分比
  public static huiHpFrameNum: number = MathUtil.secondToFrame(5); //恢复血量帧数
  public static resuWaitFrameCount: number = MathUtil.secondToFrame(1); //复活等待帧数
  public static greatMonsterTipsFrameCount: number = MathUtil.secondToFrame(30); //公告大怪提示帧数
  public static minimapTakeEffectFrameCount: number = MathUtil.secondToFrame(3); //小地图特效生效帧数
  public static desCircleRadius: number = 0.65; //指定型圆圈直径
  public static flashObstacleSuffix = '_chuan';  //闪现可穿障碍物后缀名
  public static addAttBuffDefineId: number = 39;  //死亡是防御塔、龙，攻击方全队攻击提高10%，buff配置id
  public static creatureChaZhi: number = 0.2;  //生物移动插值
  public static creatureChaZhi2: number = 0.17;  //联机非自己生物插值
  public static bulletChaZhi: number = 0.016;  //子弹移动插值
  // public static hpChaZhi:number = 0.15; //血条插值
  public static isTouchSkillBtnFlag: boolean = false; //是否触摸技能按钮
  public static isChasingFrameFlag: boolean = false;  //是否追帧中
  public static framePlaySpeed: number = 1;  //帧播放倍数
  public static isStandaloneFlag: boolean = false;  //是否单机
  public static preperformanceFrameCount = 3; //玩家移动预测推演帧数量
  public static aniPredictionFrameCount = 3; //动画推演帧数量
  public static aniPredictionFrameCount2 = 3; //联机非自己生物动画推演帧数量
  public static rotateChaZhi: number = 0.15;  //旋转插值
  public static rotateFrameMoveMaxAngle: number = 3;  //摇杆旋转释放技能每帧旋转最大移动角度
  public static dropLastRandomNum: number = -99;  //掉落上次产生的随机数
  public static characterCorpseSinkTime: number = 4.5;  //英雄尸体从死亡到下沉时间(秒)
  public static monsterCorpseSinkTime: number = 3;  //怪物尸体从死亡到下沉时间(秒)
  public static corpseSinkVec3 = new Vec3(0, -2, 0);  //尸体下沉位置向量
  public static dropsInitAngle: number = 180;  //掉落初始角度
  public static battleSoundTipsTime: number = 15 * 1000;//战斗声音提示间隔时间(毫秒)
  public static continuousKillTime: number = 30;  //判定连续击杀时间(秒)
  public static isNormalPlay: boolean = false;  //是否正常播
  public static The_enemy_has_five_seconds_sound_frame: number = 2 * 15; //敌军还有五秒到达战场音效(播放帧数)
  public static The_whole_army_launched_an_attack_sound_frame: number = 7 * 15; //全军出击音效(播放帧数)
  public static myShuiJinSoundTipsJgFrame: number = 4 * 15;  //我方水晶音效提示间隔帧数
  public static myShuiJinSoundFrame: number = 0;  //我方水晶音效提示帧数
  public static noInBattleFrameCount: number = MathUtil.secondToFrame(5); //失去战斗状态帧数
  public static piaoZiChaZhi: number = 0.05;  //飘字插值
  public static fastestWaitTime: number = 16;   //最快定时器时间ms
  public static showSelectedQuanTargetRange: number = 7; //显示选中圈目标范围
  public static killExtraGetScale: number = 0.5; //击杀额外获取比例
  public static limitDropTime: number = 900; //限制掉落时间900秒
  public static start_game_character_addAi_frame: number = 5 * 15; //开局玩家自动ai时间(aiA 75 frame AAAAA AAAA.)
  public static noOperateSeconds: number = 10;   //10秒无操作ai自动操作
  public static bossCreature: Creature = null;
  public static playingMethod: number = 0; //玩法

  //记录状态的一些变量
  public static isMyDeath: boolean = false; //自己是否死亡
  public static isEnemyTemyAllDeath: boolean = false; //敌队是否全死亡
  public static isHpBloodSpring: boolean = false;  //自己是否在血泉
  public static noOptTime: number = 3;  //无操作时间（秒）
  public static cacheStateJgTime: number = 10; //缓存状态间隔时间（秒）
  public static nextCacheStateFrameId: number = -1;  //下次缓存状态帧
  public static sameScreenRangeRadius: number = 14;  //同屏范围半径（3d码单位渲染值）
  public static roomInfo: any = null;

  public static defaultCoin: number = 35000;
  public static coinPlusPerSecond: number = 2.5;

  public static fogIsOn: boolean = true;
  public static colliderIsOn: boolean = true;
  /**
   * [PERF DIAG] Master switch for soldier (minion) collision detection.
   *
   * When `false`:
   *   - Each minion's own per-frame Creature.MoveHandle() skips both
   *     CollisionCheck and TerrainYDiffCollisionCheck entirely → saves
   *     N_minion × (creatureList.length + rectObstacles.length +
   *     terrainCubes.length) per-frame iteration work.
   *   - Other creatures' CollisionCheck loop skips iterations where the
   *     OTHER creature is a minion → heroes / towers / bosses no longer
   *     spend time pushing back against minion bodies.
   *
   * DETERMINISM WARNING:
   *   This flag CHANGES simulation behaviour. Two clients running with
   *   different values WILL desync (minions will pile through each
   *   other on one client and not on the other). It exists purely as
   *   a single-client perf-bisection tool. Leave it `true` for any
   *   multiplayer or lockstep-validated session.
   *
   * Default `true` preserves the pre-flag behaviour bit-for-bit.
   */
  public static colliderIsOnForMinions: boolean = true;
  public static gainCoinExpRange: number = 5;

  public static bulletDegreeControlMaxRange = 30;  // AA AAAA(AA)

  // public static heroHeightScaleOffset = 1;

  public static minCameraXPos = -34.7;
  public static maxCameraXPos = 33;
  public static minCameraZPos = -34;
  public static maxCameraZPos = 34.75;

  public static init(roomInfo: any = null) {
    this.isGameEndFlag = false;
    this.blueGameIsVictory = false;
    this.isStandaloneFlag = false;
    this.isNormalPlay = false;
    this.myShuiJinSoundFrame = 0;
    //结算经验计算
    let accountExpQuota = DataManager.Instance.gameConfig?.accountExpQuota;
    BattleGlobal.accountExpQuota = accountExpQuota;
    this.dropLastRandomNum = 0;
    this.isMyDeath = false;
    this.isEnemyTemyAllDeath = false;
    this.isHpBloodSpring = false;
    // iro change value from 5s to 1s because saving the stateRecord 5s after starting the battle caused a frame-synchronization issue
    this.nextCacheStateFrameId = 1 * 15;  //(start storing caches after 5 seconds from start game.)
    this.bossCreature = null;
    if (roomInfo) {
      this.roomInfo = roomInfo;
    } else {
      this.roomInfo = User.Instance.room;
    }
  }

  public static IsPointInBattleField(x : number, z : number) {
    let radian = Math.PI * -45 / 180.0;

    let xDiff = x + 591;

    let X = xDiff * Math.cos(radian) + z * Math.sin(radian);
    let Z = -xDiff * Math.sin(radian) + z * Math.cos(radian);

    if (X < BattleGlobal.maxCameraXPos && X > BattleGlobal.minCameraXPos && Z < BattleGlobal.maxCameraZPos && Z > BattleGlobal.minCameraZPos) {
      return true;
    } else {
      return false;
    }
  }


  /** 蓝队成绩 */
  public static get BlueScore(): number {
    return this.blueScore;
  }
  public static set BlueScore(value: number) {
    this.blueScore = value;
  }

  /**
   * 更新蓝队比分
   */
  public static UpdateBlueScore() {
    this.blueScore++;
    if (BattleData.executeFrameId + 1 < BattleData.newFrameId) {  //没有执行到最新的帧
      return;
    }
    BattleService.Instance.SendUploadBiFen(this.blueScore + ':' + this.redScore); //上传比分
  }

  public static getRoomInfo(): any {
    return this.roomInfo;
  }

  /** 红队成绩 */
  public static get RedScore(): number {
    return this.redScore;
  }
  public static set RedScore(value: number) {
    this.redScore = value;
  }
  /**
   * 更新红队比分
   */
  public static UpdateRedScore() {
    this.redScore++;
    if (BattleData.executeFrameId + 1 < BattleData.newFrameId) {  //没有执行到最新的帧
      return;
    }
    BattleService.Instance.SendUploadBiFen(this.blueScore + ':' + this.redScore); //上传比分
  }

  public static clear() {
    this.blueScore = 0;
    this.redScore = 0;
    this.skillTipsMap.clear();

    // added by kky1106 for ram test
    this.shadowsMap.clear(); 
    this.battleRecordData = [];
    // ---end
  }

  /**
  * 获取对战消息文本内容
  * @param chatMessage 消息对象
  * @param enterFontCount 换行字数  -1代表不手动换行
  * @param index 0、我方  1、观看直播粉丝
  */
  public static getBattleMsgContent(chatMessage: proto.Message.IChatMessage, enterFontCount: number, index: number): string {
    let characterDefine = DataManager.Instance.characters[chatMessage.fromCCharacterId];
    let name = '';
    let nameStr = '';
    if ((BattleGlobal.battleMode == BattleMode.Battle && User.Instance.user.id == chatMessage.fromId) ||
      (BattleGlobal.battleMode == BattleMode.Live && chatMessage.fromId == chatMessage.enterLiveUserId)) {  //自己玩家或被关注者
      name = chatMessage.fromName + '(' + characterDefine.Name + '):';
      nameStr = '<color=#36DA3B>' + name + '</color>';
    } else if (index == 0) {  //我方玩家
      name = chatMessage.fromName + '(' + characterDefine.Name + '):';
      nameStr = '<color=#4169E1>' + name + '</color>';
    } else if (index == 1 && BattleGlobal.battleMode == BattleMode.Battle) {  //粉丝
      name = '(粉丝)' + chatMessage.fromName + ':';
      nameStr = '<color=#4169E1>' + name + '</color>';
    } else if (index == 1 && BattleGlobal.battleMode == BattleMode.Live) {  //游客
      name = '(游客)' + chatMessage.fromName + ':';
      nameStr = '<color=#4169E1>' + name + '</color>';
    }

    let contentStr = '';
    if (enterFontCount < 0) {
      contentStr = chatMessage.msg;
    } else {
      let i = name.length;
      for (let char of chatMessage.msg) {
        i++;
        if (i % enterFontCount == 0) {  //换行
          char += '\n';
        }
        contentStr += char;
      }
    }
    // console.log('contentStr='+contentStr)
    return nameStr + '<color=#ffffff>' + contentStr + '</color>';
  }

  /**
   * 播放粒子特效
   */
  public static playParticleEffect(node: Node, isOneCall: boolean = true, scale: number = 1, duration: number = 0) {
    try {
        // Validate input
        if (!node || !node.isValid) {
            console.warn('Invalid node provided to playParticleEffect');
            return;
        }

        // Handle the main node
        if (isOneCall) {
            node.active = true;
        }

        // Set scale with proper validation
        const currentScale = node.scale;
        // let finalScale = scale || 1;
        let finalScale = 1;
        
        // Ensure we have valid scale values
        const scaleX = typeof currentScale.x === 'number' ? currentScale.x : 1;
        const scaleY = typeof currentScale.y === 'number' ? currentScale.y : 1;
        const scaleZ = typeof currentScale.z === 'number' ? currentScale.z : 1;

        node.setScale(scaleX * finalScale, scaleY * finalScale, scaleZ * finalScale);

        // Get particle system component
        const particleSystem = node.getComponent(ParticleSystem);
        
        if (particleSystem) {
            try {
                // Stop any ongoing particles and clear them
                particleSystem.stop();
                particleSystem.clear();
                
                // Set duration if provided
                if (duration > 0) {
                    particleSystem.duration = duration;
                    particleSystem.setDuration(duration);
                }
                
                // Play the particle system
                particleSystem.play();
                
                console.log(
                    `===playParticleEffect=== ${node.name} | Scale: ${node.getScale()} | Position: ${node.getPosition()} | WorldPos: ${node.worldPosition}`
                );
            } catch (particleError) {
                // console.error('Error playing particle system:', particleError);
            }
        }

        // Handle children recursively
        const childrenList = node.children;
        if (childrenList && childrenList.length > 0) {
            for (let i = 0; i < childrenList.length; i++) {
                this.playParticleEffect(childrenList[i], false, scale, duration);
            }
        }

    } catch (error) {
        console.error('Error in playParticleEffect:', error);
    }
}


  /**
  * Calculate the score (kill + assist) / deaths + (battle record list item score * quantity)
  * @param creature 
  */
  // public static calculationScore(creature:Creature){
  //     if(creature.renTou + creature.zhuGong == 0){
  //       creature.score = 0;
  //     }else if(creature.zhenWang == 0){
  //       creature.score = creature.renTou + creature.zhuGong;
  //     }else{
  //       creature.score = (creature.renTou + creature.zhuGong) / creature.zhenWang;
  //     }
  //     for(let i=0; i < creature.achievementList.length; i++){
  //       let achievementVo = creature.achievementList[i];
  //       let itemDefine = DataManager.Instance.items[achievementVo.itemId];
  //       creature.score += itemDefine.Score * achievementVo.count;
  //     }
  //     creature.score = Util.toFixed(creature.score, 1);
  // }

  // iro designed
  public static calculationScore(creature: Creature, isVictory: Boolean, playerNum: number, roomPrice: number) {
    var sysData = sys.localStorage.getItem(Constant.KEY_SYS);
    var sysDataList = [];
    if (sysData != null) sysDataList = JSON.parse(sysData);

    let battleVictoryScoreMultiple = parseFloat(sysDataList.find((item) => {
      return item.id == "battleVictoryScoreMultiple"
    }).configValue);

    let battleLoseScoreMultiple = parseFloat(sysDataList.find((item) => {
      return item.id == "battleLoseScoreMultiple"
    }).configValue);

    let battleBasePlayerScoreMultiple = parseFloat(sysDataList.find((item) => {
      return item.id == "battleBasePlayerScoreMultiple"
    }).configValue);

    let battlePlayerScoreMultipleIncrement = parseFloat(sysDataList.find((item) => {
      return item.id == "battlePlayerScoreMultipleIncrement"
    }).configValue);

    let battleBaseRoomPriceScoreMultiple = parseFloat(sysDataList.find((item) => {
      return item.id == "battleBaseRoomPriceScoreMultiple"
    }).configValue);

    let battleRoomPriceScoreMultipleIncrement = parseFloat(sysDataList.find((item) => {
      return item.id == "battleRoomPriceScoreMultipleIncrement"
    }).configValue);


    // === 1️⃣ Base score from existing logic
    let baseScore = 0;
    if (creature.zhenWang === 0) {
      baseScore = creature.renTou + creature.zhuGong;
    } else {
      baseScore = (creature.renTou + creature.zhuGong) / creature.zhenWang; // TODO zhuGong is incorrect
    }
    // kill  death assist      score    score2
    // 5     5     5           2        3.5
    // 10    3     5           5        10.1
    // 0     3     10          3.33     2.6
    // 1     4     10          2.75     2.8

    // 1   -0.8   0.5          
    // === 2️⃣ Performance points
    let perfScore = 0;
    // perfScore += creature.renTou * 5;
    // perfScore += creature.zhuGong * 2;
    // perfScore -= creature.zhenWang * 3;
    // perfScore += creature.tow * 10;
    // perfScore += creature.objectivesTaken * 30; // e.g., dragon/baron

    // === 3️⃣ Add achievement list (item bonuses)
    for (const a of creature.achievementList) {
      const def = DataManager.Instance.items[a.itemId];
      perfScore += def.Score * a.count;
    }

    let totalBase = baseScore + perfScore;

    // === 4️⃣ Win/lose multiplier
    const winMul = isVictory ? battleVictoryScoreMultiple : battleLoseScoreMultiple;
    const playerNumMul = battleBasePlayerScoreMultiple + ((playerNum - 2) / 2) * battlePlayerScoreMultipleIncrement;

    // TODO need to remove enum
    const roomPriceMul = battleBaseRoomPriceScoreMultiple + this.getRoomIndex(roomPrice) * battleRoomPriceScoreMultipleIncrement;

    let rawScore = totalBase * winMul * playerNumMul * roomPriceMul;

    // === 5️⃣ Cap
    const MAX_SCORE_PER_MATCH = 9999;
    rawScore = Math.min(rawScore, MAX_SCORE_PER_MATCH);

    // === 6️⃣ Final rounding and assignment
    creature.score = Util.toFixed(rawScore, 1);

    // Optional: XP / Rank conversion
    // creature.xp = Math.floor(creature.score * 2);
    // creature.rankPts = Math.round(creature.score);
  }

  // iro design formula2 
  public static calculationScore2(creature: Creature) {
    // kill  death assist      score    score2
    // 5     5     5           2        3.5
    // 10    3     5           5        10.1
    // 0     3     10          3.33     2.6
    // 1     4     10          2.75     2.8
    
    let killAdd = 1.0
    let deathPenalty = -0.8
    let assistAdd = 0.5
    let score = killAdd * creature.renTou + assistAdd * creature.zhuGong + deathPenalty * creature.zhenWang;
    score = score < 0 ? 0 : score;

    // for (const a of creature.achievementList) {
    //   const def = DataManager.Instance.items[a.itemId];
    //   perfScore += def.Score * a.count;
    // }
    // const MAX_SCORE_PER_MATCH = 9999;
    // rawScore = Math.min(rawScore, MAX_SCORE_PER_MATCH);

    creature.score = Util.toFixed(score, 1);
  }

  public static readonly ROOM_PRICE_INDEX: Record<number, number> = {
    0: 3, // it's for test
    10: 1,
    25: 2,
    50: 3,
    100: 4,
    200: 5,
    500: 6,
    1000: 7
  };

  public static getRoomIndex(price: number): number | undefined {
    // Access the mapping through the class name, not as a free variable
    return this.ROOM_PRICE_INDEX[price];
  }


  /**
   * 获取战绩数据
   * @param type  1、AA  2、AAAA
   */
  public static getRecordData(type: number) {
    let characterList = CharacterManager.Instance.characterList;
    if (type == 2) {  //AAAA
      //calulate the power percent
      let blueMaxScoreCreature: Creature = null;  //AAA AAAAA
      let redMaxScoreCreature: Creature = null;  //AAA AAAAA

      let roomInfo = BattleGlobal.getRoomInfo();
      var roomTypesData = sys.localStorage.getItem(Constant.KEY_ROOM_TYPES);
      var allRoomTypesList = JSON.parse(roomTypesData); 
      let room = null;
      
      if(allRoomTypesList) {
        room = allRoomTypesList.find((room) => {
          return room.id == roomInfo.roomTypeId;
        })
      };
      for (let i = 0; i < characterList.length; i++) {
        let creature = characterList[i];
        let isVictory: boolean = (creature.teamType2 == TeamType2.Blue ? this.blueGameIsVictory : !this.blueGameIsVictory);  //是否胜利          
        creature.isMvp = false;
        BattleGlobal.calculationScore2(creature);  //calculate the score
        // BattleGlobal.calculationScore(creature, isVictory, characterList.length, room.roomPrice);  //calculate the score
        if (creature.teamType2 == TeamType2.Blue && (!blueMaxScoreCreature || creature.score > blueMaxScoreCreature.score)) {
          blueMaxScoreCreature = creature;
        }
        if (creature.teamType2 == TeamType2.Red && (!redMaxScoreCreature || creature.score > redMaxScoreCreature.score)) {
          redMaxScoreCreature = creature;
        }
      }
      if (blueMaxScoreCreature) {
        blueMaxScoreCreature.isMvp = true;
      }
      if (redMaxScoreCreature) {
        redMaxScoreCreature.isMvp = true;
      }
    }

    let userInfoOtherDataMap = new HashMap();  //AAAAAAA
    let userList: Array<UserInfoVo> = [];
    for (let j = 0; j < characterList.length; j++) {
      let creature = characterList[j];
      let isVictory: boolean = (creature.teamType2 == TeamType2.Blue ? this.blueGameIsVictory : !this.blueGameIsVictory);  //是否胜利          
      let character = creature.user.character;
      userList.push(new UserInfoVo(creature.user.id, creature.renTou, creature.lianXuRenTouMax, creature.zhenWang, creature.zhuGong, creature.score,
        creature.isMvp, creature.achievementList, creature.useSportsItemList, isVictory, creature.teamType2, creature.resuCoinUseCount));

      userInfoOtherDataMap.put(creature.user.id, new UserInfoVo2(character.cid, character.level, creature.user.nickname,
        0/*creature.user.fenSiCount*/, 0,//creature.user.barrageCount, 
        (type == 1 ? creature.attributes.ATT.toFixed(1) : character?.att),
        (type == 1 ? creature.attributes.DEF.toFixed(1) : character?.def),
        (type == 1 ? character?.cPower : character?.cPower),
        (type == 1 ? creature.attributes.HP.toFixed(0) : character?.hp), character.hp, creature.ItemMgr.getItems()));
    }

    //主要数据
    let costTime = DateUtil.convertSecondsToMS(BattleData.newFrameId * NetConfig.frameTime / 1000);
    let teamInfoVo = new TeamInfoVo(User.Instance.user.id, BattleGlobal.BlueScore, BattleGlobal.RedScore, BattleGlobal.accountExpQuota, costTime, userList);
    this.battleRecordData = [teamInfoVo, userInfoOtherDataMap, BattleGlobal.roomInfo];
  }

  /**
   * 获取当前战力
   */
  private static getCurrentPower(attributes: Attributes, hp: number): Decimal {
    return Decimal.mul(attributes.ATT, 5).add(Decimal.mul(attributes.DEF, 3)).add(hp).add(attributes.CRI).add(attributes.RESU)
      .add(attributes.Speed).add(attributes.CD).add(attributes.HUIHP);
  }


  /**
   * 角度处理（包含摄像机角度偏移）
   * @param angle 
   */
  public static AngleHandle(angle: number): number {
    angle = Math.round(angle + BattleGlobal.cameraOffsetAngle);
    if (angle < 0) {
      angle = angle + 360;
    } else if (angle > 360) {
      angle = angle - 360;
    }
    return angle;
  }

  /**
   * 角度处理
   * @param angle 
   */
  public static AngleRangeHandle(angle: number): number {
    if (angle < 0) {
      angle = angle + 360;
    } else if (angle > 360) {
      angle = angle - 360;
    }
    return angle;
  }


  /**
   * 王者版游戏结束
   * @param blueGameIsVictory 蓝队是否胜利
   * @param deathShuiJin 毁灭的水晶
   */
  public static GameOver(blueGameIsVictory: boolean, deathShuiJin?: Creature) {
    if (BattleGlobal.isGameEndFlag) {
      return;
    }
    //隐藏ui
    BattleManager.Instance.uiBattle.battleUI.active = false;
    UIWorldElementManager.Instance.node.active = false;

    this.blueGameIsVictory = blueGameIsVictory;
    BattleGlobal.isGameEndFlag = true;
    ChatManager.Instance.gameMessages = [];
    ChatManager.Instance.liveMessages = [];
    
    //modified by musa to tix dodeath bug. ==start=======================
    //manual destruction
    if (!deathShuiJin) {
    // Attempt to get the opposing team's crystal; if still null, skip DoDeath
      deathShuiJin = CreatureManager.Instance.GetCreatureByClassTeamType2(Constant.CharacterClass.ShuiJin, blueGameIsVictory ? TeamType2.Red : TeamType2.Blue);
      if (deathShuiJin) {
        deathShuiJin.DoDeath(null);
      } else {
        console.warn('BattleGlobal.GameOver: No crystal found for DoDeath');
      }
    }
    //======================================end============================
    BattleManager.Instance.deathShuiJin = deathShuiJin;
    //开始结束游戏
    setTimeout(function () {
      if (BattleManager.Instance) {
        BattleManager.Instance.LookBattleTeamInfo('GameOver');
      }
    }, 500)
  }

  /**
   * 设置动画
   * @param aniState 
   * @param value 
   * @param animationController 
   */
  public static SetAnim(aniState: AniState, value: any, animationController: animation.AnimationController) {
    if (!animationController) {
      return;
    }
    for (let key in AniState) {
      if (key == AniState[aniState] || key == AniState[AniState.IsGhost] || key == AniState[AniState.IsChangeMoveAni] || key == AniState[AniState.ChangeState]) {
        continue;
      }
      animationController.setValue(key, false);
    }

    /**
     * @author vincent
     * @created_at 04/02/2026
     * @description To convert and invert the Lucian's SkillD animation.But 't doesn't affect the other hero only if "ChangeState" field is not used.
     */
    if (aniState == AniState.SkillD ) {
      animationController.setValue(AniState[AniState.ChangeState], true);
    }
    if (aniState == AniState.Idle) {
      animationController.setValue(AniState[AniState.ChangeState], false);
    }

    //==========================end===================
    animationController.setValue(AniState[aniState], value);
  }
  
  public static SetAnimBooleanValue(aniState: AniState, value: any, animationController: animation.AnimationController) {
    if (!animationController) {
      return;
    }
    // [PERF Pkg-E] Stripped per-call "IschangeMoveAni" diagnostic log
    // (this was the hottest single line in the animation pipeline).
    // Also dropped the orphan `animationController.setValue_experimental`
    // expression-statement below — it just reads a method reference and
    // discards it, doing nothing useful and adding lookup cost per call.
    animationController.setValue(AniState[aniState], value);
  }

  /**
   * 替换材质
   * @param mat 
   * @param meshRenderer 
   * @param index 
   */
  public static ReplaceMaterial(mat: Material, meshRenderer: SkinnedMeshRenderer, index: number): Material {
    //复制材质
    let material = new Material();
    material.initialize({
      effectAsset: mat.effectAsset,
      effectName: mat.effectName,
      technique: mat.technique
    })
    material.copy(mat);
    meshRenderer.setMaterial(material, index);
    return material;
  }

  /**
   * 创建生物
   * @param characterDefine 
   * @param teamType2 
   */
  public static CreateCreature(characterDefine: CharacterDefine, teamType2: TeamType2, creatureType: CreatureType, node?: Node, parentNode?: Node, user?: any, idx: number = undefined
    , birthPosition: Vec3 = null, birthRotation: Vec3 = null): Creature {
    if (!node) {
      let resource = (teamType2 == TeamType2.Red ? characterDefine.RedResource : characterDefine.Resource) || characterDefine.Resource;
      // console.log('===CreateCreature===1');

      let prefab = LoadResUtil.loadPrefab(resource);
      // console.log('===CreateCreature===2');

      node = instantiate(prefab) as Node;
      // console.log('===CreateCreature===3');

    }
    if (parentNode) {
      parentNode.addChild(node);
    }
    // console.log('===CreateCreature===4');


    //显示阴影  
    // if (characterDefine.ShadowName) {
    //   let shadowScale = characterDefine.ShadowScale ? characterDefine.ShadowScale : 1;  //阴影缩放比例
    //   let shadowNode: Node = null;
    //   //查找阴影节点
    //   let childrenList = node.parent.children;
    //   for (let n of childrenList) {
    //     if (n.name == characterDefine.ShadowName) {
    //       shadowNode = n;
    //       break;
    //     }
    //   }
    //   if (!shadowNode) {
    //     let prefab = this.shadowsMap.get(characterDefine.ShadowName);
    //     // console.log('ShadowName='+characterDefine.ShadowName+'，prefab=',prefab)
    //     shadowNode = instantiate(prefab) as Node;
    //     let scale = characterDefine.Radius * 2 * shadowScale;
    //     shadowNode.setScale(scale, scale, scale);
    //     if (characterDefine.ShadowOffset && characterDefine.ShadowOffset.length > 1) {
    //       let offsetX = characterDefine.ShadowOffset[0];
    //       let offsetZ = characterDefine.ShadowOffset[1];
    //       shadowNode.setPosition(shadowNode.position.x + offsetX, shadowNode.position.y, shadowNode.position.z + offsetZ);
    //     }
    //   }
    //   shadowNode.active = true;
    //   node.parent.addChild(shadowNode);
    // }
    // console.log('===CreateCreature===6');


    let creature: Creature = new Creature(teamType2, node, characterDefine, user, creatureType, birthPosition, birthRotation);
    console.log('===CreateCreature=== characterDefine : ', characterDefine.Name);

    if (creatureType == CreatureType.Character) {
      CharacterManager.Instance.AddCharacter(creature);
      // console.log('===CreateCreature===8');

    }
    CreatureManager.Instance.AddCreature(creature.node, creature, idx);
    // console.log('===CreateCreature===9');

    return creature;
  }

  /**
   * 获取生物颜色
   * @param creature 
   * @returns 
   */
  public static getCreatureColor(creature: Creature): Color {
    if (creature.user && creature.user.id == User.Instance.user.id) {  //自己
      return this.myColor2;
    }

    if (creature.teamType2 == BattleManager.Instance.currentCharacter.teamType2) {  //友队
      return BattleGlobal.friendColor2;
    } else {  //敌队
      return BattleGlobal.enemyColor2;
    }
  }

  /**
   * 效验技能是否中断（包含手动取消释放和中了眩晕、冰冻等原因导致的技能中断）
   * @param creature 
   */
  public static validateIsSkillInterrupt(creature: Creature, skill?: Skill): boolean {
    if (creature) {
      if (!skill) {
        skill = creature.SkillMgr.getSkillByAniState(creature.aniState);
      }
      if (skill && skill.isStopCasting) {
        return true;
      }
    }
    return false;
  }

  /**
   * 修改x、y分量上的角度
   * @param x 
   * @param y 
   * @param angle 
   * @returns 
   */
  public static changeXYAngle(x: number, y: number, angle: number) {
    let tha = Math.PI / (180 / angle);
    var value = Math.sqrt(x * x + y * y);

    var cos1 = x / value;
    var sin1 = y / value;

    var cos2 = Math.cos(tha);
    var sin2 = Math.sin(tha);

    var cos3 = cos1 * cos2 - sin1 * sin2;
    var sin3 = sin1 * cos2 + cos1 * sin2;
    return new Vec2(Number((value * cos3).toFixed(2)), Number((value * sin3).toFixed(2)));
  }

  /**
   * 根据距离获取音效播放系数
   * @param soundPos 当前位置
   * @param earPos  目标位置
   * @param maxDist 最大声音距离范围  
   * @returns 
   */
  public static getVolumeByDist(soundPos: { x: number, y: number, z: number }, earPos: { x: number, y: number, z: number }, maxDist: number = 2) {
    let dx = Math.abs(soundPos.x - earPos.x);
    let dz = Math.abs(soundPos.z - earPos.z);
    let dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 1.0) {
      return 1.0;
    }
    let factor = 1.0 / (dist / maxDist);
    if (factor > 1.0) {
      factor = 1.0;
    }
    if (factor < 0.1) {
      factor = 0;
    }
    return factor
  }

  /**
   * 播放战斗公共音效
   */
  public static async PlayBattleCommonSound(frameId: number) {
    if (frameId == this.The_enemy_has_five_seconds_sound_frame) {
      BattleSoundTipsManager.Instance.PlaySound(SoundDefine.The_enemy_has_five_seconds);
    } else if (frameId == this.The_whole_army_launched_an_attack_sound_frame) {
      BattleSoundTipsManager.Instance.PlaySound(SoundDefine.The_whole_army_launched_an_attack);
    }
  }

}