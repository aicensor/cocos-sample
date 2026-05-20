import { EventManager } from '../../Common/Event/EventManager';
import { OptType } from './../enums/OptType';
import { BattleService } from '../../../Services/BattleService';
import { NetConfig } from '../../../Network/NetConfig';
import { EventType } from '../../Common/Event/EventType';
import { LogUtil } from '../../../Log/LogUtil';
import { User } from '../../../Models/User';
import { DataManager } from '../../../Managers/DataManager';
import { CreatureManager } from './../Managers/CreatureManager';
import { CullDiagOverlay } from "../Utils/CullDiagOverlay";
import { PerfFlagsPanel } from "../Utils/PerfFlagsPanel";
import { TeamType2 } from './../enums/TeamType2';
import { MathUtil } from '../../../Utils/MathUtil';
import { _decorator, instantiate, Node, Component, Vec3, AnimationComponent, Prefab, UITransform, game, director, CameraComponent, Material, Texture2D, sys, Camera, Vec2, Game } from 'cc';
const { ccclass, property } = _decorator;
import { GameStatus } from '../enums/GameStatus';
import { CharacterManager } from './CharacterManager';
import { LogicRenderConvert } from '../Utils/LogicRenderConvert';
import { LocalStorageUtil } from '../../../Utils/LocalStorageUtil';
import { UIMinimapManager } from '../Minimap/UIMinimapManager';
import { Creature } from '../Enities/Creature';
import { BattleContext } from '../Models/BattleContext';
import { CollisionCheckManager} from './CollisionCheckManager';
// import { CollisionCheckManager } from './CollisionCheckManager';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { RandomUtil } from '../Utils/RandomUtil';
import { DesyncDetector } from '../Utils/DesyncDetector';
import { SkillTipsType } from '../enums/SkillTipsType';
import { SkillTipsSize } from '../Vo/SkillTipsSize';
import { TargetType } from '../enums/TargetType';
import { AniState } from '../enums/AniState';
import { BattleMode } from '../enums/BattleMode';
import { HandlerFrameResult } from '../enums/HandlerFrameResult';
import { UIBattle } from '../UIBattle';
import { UIGameLoadIn } from '../UI/UIGameLoadIn';
import { UIDieInBattle } from '../UI/UIDieInBattle';
import { UIGameProgressRecovery } from '../UI/UIGameProgressRecovery';
import { UserInfoVo } from '../../../Vo/UserInfoVo';
import { TeamInfoVo } from '../../../Vo/TeamInfoVo';
import { EncryptUtil } from '../../../Utils/EncryptUtil';
import { RoomService } from '../../../Services/RoomService';
import { NetClientBattle } from '../../../Network/Battle/NetClientBattle';
import { CharacterStateBackupsVo } from '../Vo/CharacterStateBackupsVo';
import { Util } from '../../../Utils/Util';
import { NetClient } from '../../../Network/NetClient';
import { BattleData } from '../Utils/BattleData';
import { UIPlayerIcons } from '../UI/UIPlayerIcons';
import { UserInfoVo2 } from '../../../Vo/UserInfoVo2';
import { UIGameOver } from '../UIGameOver';
import { LookRecordType } from '../enums/LookRecordType';
import { UIWorldElementManager } from '../UIWorldElementManager';
import { FXManager } from '../Effects/FXManager';
import { PoolManager } from '../../../Managers/PoolManager';
import { SpawnMonManager } from '../SpawnMon/SpawnMonManager';
import { DataUtil } from '../../../Utils/DataUtil';
import { BattleSoundTipsManager } from './BattleSoundTipsManager';
import { StateHandleManager } from '../StateRecord/StateHandleManager';
import { CallMonster } from '../SpawnMon/CallMonster';
import { SoundDefine } from '../../../../../Scripts/Sound/SoundDefine';
import { SoundManager } from '../../../../../Scripts/Sound/SoundManager';
import AdManager from '../../../../../Scripts/Platform/Sdk/AdManager';
// import { CustomAdType } from '../../../../../Scripts/Platform/Sdk///WeChatAd';
import { Constant } from '../../../../../Scripts/Utils/Constant';
import { MatchService } from '../../../Services/MatchService';
import { UIManager } from 'db://assets/Scripts/UI/Common/UIManager';
import { UINetReconnect } from '../../Common/UINetReconnect';
import { MessageBox } from '../../Common/MessageBox';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { LoadingManager } from '../../../LoadingManager';
import proto from '../../../../Proto/proto.js';
import { RenderScaleOpt } from '../Utils/RenderScaleOpt';
import { ChasingBudgetOpt } from '../Utils/ChasingBudgetOpt';
import { LogicFrameDiagOpt } from '../Utils/LogicFrameDiagOpt';


@ccclass('BattleManager')
export class BattleManager extends Component {

  public static Instance: BattleManager = null;

  private timer = null;
  private recProTimer = null;
  private handleFrameTimer = null;
  private fastestTimer = null;
  public gameStatus = GameStatus.None;  //游戏状态

  //友方、敌方位置,友方=》蓝队  敌方=》红队
  @property([Node])
  public MyTeam = [];
  @property([Node])
  public EnemyTeam = [];
  @property(Node)
  public camera: Node = null;
  @property(Node)
  public spawnMonsterNode: Node = null;   //怪物节点
  @property(Node)
  public npcMoveWayNode: Node = null;   //npc路径节点
  @property([Prefab])
  public skillTipsPrefabs = [];   //技能提示prefab
  @property(Texture2D)
  public shihuaTexture2D: Texture2D = null;   //石化贴图
  @property(Node)
  public MyBattleItemNode: Node = null;  //我的战斗道具存放节点
  @property(Node)
  public AllBattleEffectsNode: Node = null;  //所有战斗特效存放节点
  @property(UIBattle)
  public uiBattle: UIBattle = null;

  @property(UIGameLoadIn)
  public uiGameLoadIn: UIGameLoadIn = null;

  @property([Prefab])
  public shadowPrefabs: Array<Prefab> = [];   //阴影prefab

  @property(UIGameProgressRecovery)
  public uiGameProgressRecovery: UIGameProgressRecovery = null;


  @property(UIDieInBattle)
  public uiDieInBattle: UIDieInBattle = null;
  @property(UIPlayerIcons)
  public uiPlayerIcons: UIPlayerIcons = null;

  @property(Node)
  public RectObstaclesNode: Node = null;  //矩形障碍物节点

  @property(Node)
  public TerrainYDiffNode: Node = null;  //矩形障碍物节点

  @property(Node)
  public BlueBirthPlaceEffectsNode: Node = null;  //蓝队出生地特效节点
  @property(Node)
  public RedBirthPlaceEffectsNode: Node = null;  //红队出生地特效节点
  @property(Node)
  public LogicRangeTargetTestNode: Node;  //逻辑范围目标测试
  @property([Node])
  public BlueHeroMoveWayNodeArr: Array<Node> = [];  //蓝队英雄寻路集合-下路
  @property([Node])
  public RedHeroMoveWayNodeArr: Array<Node> = [];  //红队英雄寻路集合-下路
  @property(CallMonster)
  public callMonster:CallMonster;
  @property(Node)
  public MapLoL:Node;

  
  @property(Node)
  public PathwayNodes: Node = null;  //矩形障碍物节点

  public BlueHeroMoveWayNodeArrUp: Array<Node> = null;  //蓝队英雄寻路集合-上路
  public RedHeroMoveWayNodeArrUp: Array<Node> = null;  //红队英雄寻路集合-上路

  public currentCharacter: Creature = null;  //当前角色
  public enemyCharacter: Creature = null;  //当前角色
  public deathShuiJin: Creature = null;  //被毁灭的水晶
  public camCharDis: number = 0;  // 相机到主角的距离

  // public isRecProFlag:boolean = true; //是否恢复进度中
  private recordUserTimer = null;

  public isLookAtCharacterFlag: boolean = true; //是否跟随主角
  public isLookAtBulletFlag: boolean = false; //是否跟随主角
  private onSpawnInit: boolean = true;//是否需要刷怪

  public isAddListener: boolean = false; //是否开始监听事件
  private startBattleTimer = null;
  public percent_: number = 0;   //加载进度百分比
  public cameraDisOffset: Vec3 = new Vec3();  //相机距离偏移
  private cameraAngleOffset: Vec3 = new Vec3();  //相机角度偏移
  public cameraComponent: CameraComponent = null;
  private fastestWaitTime:number = BattleGlobal.fastestWaitTime;

  private mStartTime = Date.now();

  onLoad(){
    BattleManager.Instance = this;
    EventManager.Instance.addListener(EventType.OnForceGameOverRes, this.OnForceGameOver, this);
    this.Clear();
    // [DIAG] Build the runtime perf-flags panel on first battle load.
    // Idempotent — safe to call again on later battles. Also restores
    // persisted flag values from localStorage before any UI renders.
    PerfFlagsPanel.ensureCreated();
    if (Constant.IsTestHeroMode) {
      this.doPreloadForTest();
    } else {
      // this.start2();
    }

    // console.log('===AAAA======================'+BattleGlobal.playingMethod)
  }

  private async doPreloadForTest() {
    // await DataManager.Instance.Load();
    console.log('test hero load data manager finish');
    const loadedGameAssets: any[] = [];
    let _this = this;                          // keep a stable reference

    let time0 = Date.now();


    let len = Constant.ResGameBundleListWithPathForTest.length;
    for (let i = 0; i < len; i++) {
        let time1 = Date.now();
        let data = await LoadResUtil.loadDirWithPath(Constant.ResBundleList[0], Constant.ResGameBundleListWithPathForTest[i]);
        loadedGameAssets.push(...data);
    }

    LoadResUtil.setLoadedAssets(loadedGameAssets);
    console.log('test hero load game assets cost time : ', Date.now() - time0);
    time0 = Date.now();
    const loadedBattleAssets: any[] = [];
    len = Constant.ResBattleBundleListWithPathForTest.length;
        // let loadPerStep = Math.round(100 / len);
    for (let i = 0; i < len; i++) {
        let time1 = Date.now();
        let data;
            data = await LoadResUtil.loadDirWithPath(Constant.ResBattleBundleList[0], Constant.ResBattleBundleListWithPathForTest[i]);
        // console.log('=============load battle assets time analyze, dir name : ' + Constant.ResBattleBundleListWithPath[i] + ' : ', Date.now() - time1, ' load start time : ', time1);
        loadedBattleAssets.push(...data);
    }

    LoadResUtil.setLoadedAssets(loadedBattleAssets);
    console.log('test hero load battle assets cost time : ', Date.now() - time0);

    // this.isLoadedAssets = true;
    // Constant.isLoadingAssets = false;
    DataManager.Instance.Load();
    Constant.FinishLoadTestModeAssets = true;
    this.start2();
    // director.loadScene('Map01');
  }

  // private async startLoadAssets() {
  //   // await DataManager.Instance.Load();
  //   console.log('test hero load data manager finish');
  //     const loadedAssets: any[] = [];
  //     let _this = this;                          // keep a stable reference

  //     let time0 = Date.now();


  //     let len = Constant.ResGameBundleListWithPathForTest.length;
  //     for (let i = 0; i < len; i++) {
  //         let time1 = Date.now();
  //         let data = await LoadResUtil.loadDirWithPath(Constant.ResBundleList[0], Constant.ResGameBundleListWithPathForTest[i]);
  //         loadedAssets.push(...data);
  //         ;
  //     }

  //     LoadResUtil.setLoadedAssets(loadedAssets);
  //     await this.OnBattleResourceLoad();
  // }

  // async OnBattleResourceLoad() {
  //     let time0 = Date.now();
  //     const loadedAssets: any[] = [];
  //     let len = Constant.ResBattleBundleListWithPathForTest.length;
  //         // let loadPerStep = Math.round(100 / len);
  //     for (let i = 0; i < len; i++) {
  //         let time1 = Date.now();
  //         let data;
  //             data = await LoadResUtil.loadDirWithPath(Constant.ResBattleBundleList[0], Constant.ResBattleBundleListWithPathForTest[i]);
  //         // console.log('=============load battle assets time analyze, dir name : ' + Constant.ResBattleBundleListWithPath[i] + ' : ', Date.now() - time1, ' load start time : ', time1);
  //         loadedAssets.push(...data);
  //     }

  //     LoadResUtil.setLoadedAssets(loadedAssets);
  //     time0 = Date.now();
  //     // this.isLoadedAssets = true;
  //     // Constant.isLoadingAssets = false;
  //     DataManager.Instance.Load();
  //     Constant.FinishLoadTestModeAssets = true;
  //     this.start2();
  //     // director.loadScene('Map01');
  // }

  Clear() {
    game.frameRate = 61;
    CharacterManager.Instance.Clear();
    CreatureManager.Instance.Clear();
    CollisionCheckManager.Instance.Clear();
    BattleGlobal.clear(); //清空对战数据
    SpawnMonManager.Instance.Clear();
    PoolManager.instance.clearAll();
    BattleSoundTipsManager.Instance.Clear();  //战斗声音提示管理器清理
    // console.log('BattleManager Clear')

    // added by kky1106 for ram test
    BattleData.clear();
    // ---end
  }



  async start() {
    if (Constant.IsTestHeroMode) {
      return;
    }
    this.start2();
  }
  async start2() {
    

    // save user into storate
    // let userStr = JSON.stringify(User.Instance.user);
    // LocalStorageUtil.SetItem(LocalStorageUtil.testUser, userStr);

    
    // save room info into storate
    // let roomStr = JSON.stringify(User.Instance.room);
    // LocalStorageUtil.SetItem(LocalStorageUtil.testRoom, roomStr);

    if (Constant.IsTestHeroMode) {
      // let userStr = JSON.stringify(User.Instance.user);
      let userStr = LocalStorageUtil.GetItem(LocalStorageUtil.testUser);
      let user : proto.Message.NUser = JSON.parse(userStr) || {};
      User.Instance.user = user;

      let roomStr = LocalStorageUtil.GetItem(LocalStorageUtil.testRoom);
      let room : proto.Message.INRoom = JSON.parse(roomStr) || {};
      room.my.splice(1 ,2);
      room.enemy.splice(1 ,2);
      // room.my[1] = null;
      // room.my[2] = null;
      // room.enemy[1] = null;
      // room.enemy[2] = null;
      let myDefine:any = null;
      let enemyDefine:any = null;
      for (const key in DataManager.Instance.characters) {
        const characterDefine = DataManager.Instance.characters[key];
        if (characterDefine && characterDefine.Resource) {
            // Extract just the numeric part from resource name
            if (characterDefine.Resource === Constant.MyHeroResouce) {
                myDefine = characterDefine;
            }
            if (characterDefine.Resource === Constant.EnemyHeroResource) {
              enemyDefine = characterDefine;
          }
        }
      }
   
      room.my[0].cCharacterId = myDefine.ID;
      room.enemy[0].cCharacterId = enemyDefine.ID;
      User.Instance.room = room;

      await MatchService.Instance.LoadCharacResForTest(room);
      // Constant.battleSocketUrl = "ws://192.168.1.55:9002/ws";
      BattleGlobal.battleMode = BattleMode.Battle;  //设置为对局模式    
      LocalStorageUtil.SetItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id, '');
    } else {

    }

    this.isAddListener = false;
    // SoundManager.Instance.PlayMusic(SoundDefine.Music_Battle);
    this.cameraComponent = this.camera.getComponent(CameraComponent);

    // [PERF Pkg-F] Apply 3D-only render-scale once the battle camera is
    // available. No-op when RenderScaleOpt.RENDER_SCALE >= 1.0. UI cameras
    // are not touched — skill buttons / HP / minimap stay native sharp.
    RenderScaleOpt.apply(this.cameraComponent);

    this.percent_ = 5;
    BattleGlobal.init();  //战斗数据初始化, AAAAAAA
    let hasStateRecordStr = LocalStorageUtil.GetItem(LocalStorageUtil.stateRecordKey+User.Instance.user.id);
    BattleData.init(!!hasStateRecordStr);

    //初始话英雄寻路上路位置, AA AAAA AAAA AAAA AA
    this.BlueHeroMoveWayNodeArrUp = [];
    for (let n of this.BlueHeroMoveWayNodeArr) {
      let node = instantiate(n);
      node.setPosition(-node.position.x, node.position.y, node.position.z);
      n.parent.addChild(node);
      this.BlueHeroMoveWayNodeArrUp.push(node);
    }
    this.RedHeroMoveWayNodeArrUp = [];
    for (let n of this.RedHeroMoveWayNodeArr) {
      let node = instantiate(n);
      node.setPosition(-node.position.x, node.position.y, node.position.z);
      n.parent.addChild(node);
      this.RedHeroMoveWayNodeArrUp.push(node);
    }
    this.percent_ = 10;
    //获取相机初始位置, CameraAAAAA
    this.camera.getPosition(this.cameraDisOffset);
    this.camera.rotation.getEulerAngles(this.cameraAngleOffset);

    //初始化阴影 AAAAAA
    for (let i = 0; i < this.shadowPrefabs.length; i++) {
      let prefab = this.shadowPrefabs[i];
      BattleGlobal.shadowsMap.put(prefab.name, prefab);
    }

    // console.log('BattleManager start creatureMap len：'+CreatureManager.Instance.creatureMap.values().length)
    console.log('test hero create creatures===')
    CharacterManager.Instance.noRobotCount = 0;

    //创建角色,  AAAAAA
    CharacterManager.Instance.CreateCharacter(TeamType2.Blue);  //蓝队 AA
    this.percent_ = 40; 
    CharacterManager.Instance.CreateCharacter(TeamType2.Red);  //红队   AA

    // if (this.currentCharacter && this.currentCharacter.teamType2 == TeamType2.Red) {
    //   this.cameraDisOffset.z *= -1;
    //   this.cameraAngleOffset.y += 90;
    // }

    
    if(BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree){   //3v3
     if (CharacterManager.Instance.noRobotCount <= 1) {
       BattleGlobal.isStandaloneFlag = true;
      //  console.warn(User.Instance.room.roomId + '，单机模式====================================================================')
     } else {
      //  console.warn(User.Instance.room.roomId + '，联机模式====================================================================')
     }
    }else if(BattleGlobal.playingMethod == Constant.PlayingMethod.OnlineBattle){     //大乱斗，测试先设置为单机
      BattleGlobal.isStandaloneFlag = true;
    }     

    this.percent_ = 70;
    console.log('===uiPlayerIconsAA===')
    await this.uiPlayerIcons.init();
    this.percent_ = 80;
    console.log('===AAAAAAAAA===')
    //小地图初始化
    UIMinimapManager.Instance?.Init();
    // this.percent_ = 85;
    // //创建出生地特效
    // let birthPlaceEffectsName = BattleGlobal.birthPlaceEffectsName;
    this.BlueBirthPlaceEffectsNode.active = false;
    this.RedBirthPlaceEffectsNode.active = false;
    // let BlueEffectNode = FXManager.Instance.PlayEffect2(birthPlaceEffectsName, this.BlueBirthPlaceEffectsNode.worldPosition, this.BlueBirthPlaceEffectsNode);
    // let RedEffectNode = FXManager.Instance.PlayEffect2(birthPlaceEffectsName, this.RedBirthPlaceEffectsNode.worldPosition, this.RedBirthPlaceEffectsNode);
    // console.log('创建出生地特效完成 BlueEffectNode=' + BlueEffectNode + ',RedEffectNode=' + RedEffectNode)

    this.percent_ = 90;

    console.log('===AAAAA===')
    //初始化技能提示模型
    for (let i = 0; i < this.skillTipsPrefabs.length; i++) {
      let node = instantiate(this.skillTipsPrefabs[i]) as Node;
      BattleGlobal.skillTipsMap.put(node.name, node);
    }

    this.gameStatus = GameStatus.GameIn;

    EventManager.Instance.dispatch(EventType.OnBattleGameIn);

    //读取缓存状态
    let stateRecordStr = LocalStorageUtil.GetItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id);    
    if (stateRecordStr) {  //存在缓存状态，回滚所有状态: AAAAAA
      this.onSpawnInit = false;
      //added by musa
      BattleData.recoverFrameData();
      StateHandleManager.Instance.rollbackAllState(stateRecordStr);
    } else {
      this.onSpawnInit = true;
      // EventManager.Instance.dispatch(EventType.OnSpawnInit);
    }
    // console.log("===stateRecordStr===" + stateRecordStr + " : " + this.onSpawnInit);
    //BattleData.recoverFrameData();  //恢复帧数据 :  frameAAA AAAA

    this.percent_ = 95;
    let this_ = this;

    //处理逻辑帧定时器
    let handleFrameWaitTime: number = NetConfig.frameTime;
    
    this.handleFrameTimer = setInterval(async function () {
      //对局模式判断执行帧和最新帧小于等于允许冗余帧数量，按照正常频率播，否则加速播
      //观看直播模式判断差距帧数量总时间小于接收帧间隔时间，按照正常频率播，否则加速播
      let gapFrameCount = BattleData.newFrameId - BattleData.executeFrameId;  //差距帧数量
      // console.log("===recover frameId===" + BattleData.newFrameId + " : " + BattleData.executeFrameId + " : " + BattleData.redundantFrameCount);
      if ((BattleGlobal.battleMode == BattleMode.Battle && gapFrameCount <= BattleData.redundantFrameCount) /*||
        (BattleGlobal.battleMode == BattleMode.Live && MathUtil.frameToMillisecond(gapFrameCount) < NetConfig.LiveIntervalForwardTime)*/) {  //正常播
        BattleGlobal.isChasingFrameFlag = false;
        //处理帧操作
        let handlerFrameResult = await this_.OnHandlerFrame();
        BattleData.RepairFrameRequest(handlerFrameResult, handleFrameWaitTime);
      } else {//加速播
        BattleGlobal.isChasingFrameFlag = true;
      }
      
      if (gapFrameCount < 50) {
        BattleGlobal.framePlaySpeed = 1;
        BattleGlobal.isNormalPlay = true;
      } else {
        BattleGlobal.framePlaySpeed = NetConfig.frameTime / this_.fastestWaitTime;
        BattleGlobal.isNormalPlay = false;
      }
    }, handleFrameWaitTime);

    //最快定时器
    // let isIos = (sys.os == 'iOS');
    // console.log("是否为ios=" + isIos)
    // let fastestWaitTime:number = BattleGlobal.fastestWaitTime;
    // this.fastestTimer = setInterval(async function () {
    //   await this_.ChasingFrame(fastestWaitTime);
    // }, fastestWaitTime);

    if (BattleGlobal.battleMode == BattleMode.Battle) {    //对局模式
      if (BattleGlobal.isExistBattleFlag) {  //存在对局，追帧
        // this.uiGameLoadIn.hide();
      } else {  //从第一帧开始同步
        //定时发送开始战斗准备就绪请求
        if (!BattleGlobal.isStandaloneFlag) {  //非单机
          BattleService.Instance.SendStartBattle();
          this.startBattleTimer = setInterval(function () {
            if (BattleData.handleFrameId >= 0) {
              this_.OnStartBattle();
              return;
            }
            BattleService.Instance.SendStartBattle();

          }, 2000)
        }
      }
      // setTimeout(function () { // blocked by kky1106 for ram test
        //创建出生地特效
        if(!this_.BlueBirthPlaceEffectsNode || !this_.RedBirthPlaceEffectsNode){
          return;
        }
        let birthPlaceEffectsName = BattleGlobal.birthPlaceEffectsName;
        let BlueEffectNode = FXManager.Instance.PlayEffect2(birthPlaceEffectsName, this_.BlueBirthPlaceEffectsNode.worldPosition, this_.BlueBirthPlaceEffectsNode);
        let RedEffectNode = FXManager.Instance.PlayEffect2(birthPlaceEffectsName, this_.RedBirthPlaceEffectsNode.worldPosition, this_.RedBirthPlaceEffectsNode);
        console.log('===AAAANodeAA FXManager BlueEffectNode=' + BlueEffectNode + ', RedEffectNode=' + RedEffectNode)
        if (this_.onSpawnInit) {
          EventManager.Instance.dispatch(EventType.OnSpawnInit);
        }
        // AdManager.Instance.ShowCustomAd(CustomAdType.One);
      // }, 0) // blocked by kky1106 for ram test
      /* “iro modified this value (which determines when towers 
                are created on the battlefield). The value was changed from 2000 to 0, 
                because saving the state record before the tower has been created 
                caused a “no‑tower” issue for players who recover the game.*/

    } else if (BattleGlobal.battleMode == BattleMode.Live) {  //观看直播模式，追帧
      // this.uiGameLoadIn.hide();
    }
    this.percent_ = 100;
    this.StartMonitorFrame();
    game.on(Game.EVENT_PAUSE, function () {
      this_.mStartTime = Date.now();
      console.log("===vincent===EVENT_PAUSE");
         });

    game.on(Game.EVENT_RESUME, function () {
      console.log("===vincent: EVENT_RESUME===");
      });
    game.on(Game.EVENT_CLOSE, function () {
      this_.mStartTime = Date.now();
      console.log("===vincent===EVENT_CLOSE");
         });
    game.on(Game.EVENT_RESTART, function () {
      this_.mStartTime = Date.now();
      console.log("===vincent===EVENT_RESTART");
         });     
    // BattleSoundTipsManager.Instance.Init();  //战斗声音提示管理器初始化 // blocked by kky1106 for ram test
  }

  /**
   * 追帧
   * @description AAAAA AAAAAA AAAAAA AAAA
   */
  private async ChasingFrame(fastestWaitTime: number) {
    if (BattleGlobal.isGameEndFlag) {  //游戏结束
      return;
    }

    this.fastestWaitTime = fastestWaitTime;
    //处理帧操作
    if (BattleGlobal.isChasingFrameFlag) {
      // [PERF Pkg-G] Budgeted catch-up loop. When ENABLED, runs multiple
      // OnHandlerFrames per render tick (faster recovery from network
      // jitter) but bails out the instant cumulative time exceeds
      // BUDGET_MS so the render loop never blocks long enough to drop
      // a visible frame. When DISABLED, falls through to the original
      // single-frame-per-tick behavior — bit-for-bit identical to the
      // pre-Pkg-G code path.
      if (ChasingBudgetOpt.shouldUseBudgetedLoop()) {
        const start = ChasingBudgetOpt.now();
        const budgetMs = ChasingBudgetOpt.getBudgetMs();
        const maxFrames = ChasingBudgetOpt.getMaxFramesPerTick();
        let processed = 0;
        let budgetHit = false;
        while (BattleGlobal.isChasingFrameFlag) {
          // Always do at least one frame per tick (preserves legacy
          // throughput when each OnHandlerFrame is already slower than
          // the budget on its own).
          const handlerFrameResult = await this.OnHandlerFrame();
          BattleData.RepairFrameRequest(handlerFrameResult, fastestWaitTime);
          processed++;
          if (processed >= maxFrames) break;
          if (ChasingBudgetOpt.now() - start > budgetMs) {
            budgetHit = true;
            break;
          }
        }
        ChasingBudgetOpt.onTickEnd(
          processed,
          ChasingBudgetOpt.now() - start,
          budgetHit
        );
      } else {
        // Legacy single-frame path. Identical to original code.
        // console.log("===ChasingFrame===" + fastestWaitTime);
        let handlerFrameResult = await this.OnHandlerFrame();
        BattleData.RepairFrameRequest(handlerFrameResult, fastestWaitTime);
      }
    }

    //预表现
    // BattleData.DoPrediction();
    // BattleData.DoPredictionMyRotate(); // Blocked by kky1106 origin code
    if(BattleManager.Instance.currentCharacter)BattleData.DoPredictionMyRotate(); // Added by kky1106

    //更新世界UI
    // let uiWorldElementManager = UIWorldElementManager.Instance;
    // if (uiWorldElementManager) {
    //   uiWorldElementManager.updateRendering();
    // }
  }


  /**
   * 开始战斗准备就绪响应
   */
  public OnStartBattle() {
    console.log('OnStartBattle')
    clearInterval(this.startBattleTimer);
    // this.uiGameLoadIn.hide();
  }

  /**
   * 开始监听帧事件
   */
  private StartMonitorFrame() {
    console.log('===StartMonitorFrame===')
    this.isAddListener = true;
    let this_ = this;
    if (BattleGlobal.battleMode == BattleMode.Battle) {
      this.timer = setInterval(function () {
        BattleData.CapturePlayerOpts();
      }, NetConfig.frameTime)
      EventManager.Instance.addListener(EventType.OnTeamInfoLook_UI, this.OnTeamInfoLook_UI, this);
      EventManager.Instance.addListener(EventType.OnMyDeathUI, this.OnMyDeathUI, this);
    }
    //记录用户请求
    this.recordUserTimer = setInterval(function () {
      if (BattleData.handleFrameId >= 0) {
        clearInterval(this_.recordUserTimer)
        return;
      }
      BattleService.Instance.SendRecordUser();
    }, 1000)

  }

  private lastHandlerFrameTime: any = Date.now();
  /**
   * 处理帧操作
   * @description AAAA(frame)A AAA AAAA
   */
   private async OnHandlerFrame(): Promise<HandlerFrameResult> {
    // console.log('prediction test : handler frame time duration : ', Date.now() - this.lastHandlerFrameTime);
    this.lastHandlerFrameTime = Date.now();
    let frameId = BattleData.handleFrameId + 1;
    // [PERF Pkg-H] Start logic-frame diagnostics. No-op when disabled.
    // The try/finally below guarantees frameEnd() runs on every return
    // path (early exits AND the success path) so timing pairs always
    // balance and the ring buffer never gets a half-started frame.
    LogicFrameDiagOpt.frameStart(
      frameId,
      CreatureManager.Instance.orderedCreatureList.length
    );
    try {
    // if(frameId % 50 == 0){
    //   //console.log('OnHandlerFrame frameId='+frameId)
    // }
    let isPrediction: boolean = false;  //是否预测
    let isNoServerFrameData: boolean = false;  //是否无服务器帧数据

    //获取帧操作集合
    let userFrameHandleMap = BattleData.getFrameData(frameId);
 
    // //console.log('OnHandlerFrame userFrameHandleMap=', userFrameHandleMap)
    if (!userFrameHandleMap) {  //无服务器下发帧数据  AAAAAAAA AAAAAA AAA AAAAA.
    //added by musa
      if(BattleGlobal.isChasingFrameFlag){
        return HandlerFrameResult.NoFrameData;
      }
     
      isNoServerFrameData = true;
      userFrameHandleMap = BattleData.clientPredictionFrameHandles.get(frameId);  //从客户端预测map中取
      if (!userFrameHandleMap) {  //无客户端预测帧数据
        // console.log('no frame data from server and clientPredictionMap');
        return HandlerFrameResult.NoFrameData;
      }else{
        isPrediction = true;
      }
    }
    if(!isPrediction){
      if (BattleData.executeFrameId >= frameId) {
        console.log('Prediction test - executeFrameId is bigger than frameId：' + BattleData.executeFrameId)
        return HandlerFrameResult.NotRepeatFrame;
      }
      BattleData.executeFrameId = frameId;
    }else{
      if (BattleData.predictionExecuteFrameId >= frameId) {
        console.log('Prediction test - predictionExecuteFrameId is bigger than frameId：' + BattleData.predictionExecuteFrameId)
        return isNoServerFrameData ? HandlerFrameResult.NoFrameData : HandlerFrameResult.NotRepeatFrame;
      }
      BattleData.predictionExecuteFrameId = frameId;
    }
    // console.log('Prediction test - frameId : ' + frameId + ' isPrediction ' + (isPrediction ? 'True' : 'False'))

    // [DESYNC-TEST] Tag every RNG call made during this frame's processing
    // with the current frame id. Purely diagnostic — does not affect any
    // RNG output, so game behavior is unchanged. Used to align the two
    // tabs' RNG traces frame-by-frame when diagnosing re-login desyncs.
    // Gated by the DesyncDetector master switch (default off) so the field
    // assignment is skipped in production.
    if (DesyncDetector.enabled) {
      RandomUtil.setCurrentFrameDiag(frameId);
    }

    //执行帧操作
    BattleData.DoHandlerFrame(userFrameHandleMap, undefined, isPrediction);

    if(isPrediction){      
      return isNoServerFrameData ? HandlerFrameResult.NoFrameData : HandlerFrameResult.Success;
    } 
    // //console.log(frameId)
    //玩家出生地回血
    CharacterManager.Instance.birthPlaceWindHp(frameId, TeamType2.Blue);
    CharacterManager.Instance.birthPlaceWindHp(frameId, TeamType2.Red);

    // 同步生物逻辑
    // [PERF] Walk the ordered list directly — was allocating a fresh
    // array each frame via creatureMap.values() (which keys/values the
    // underlying Map-as-object and pushes into a new array).
    let creatureList = CreatureManager.Instance.orderedCreatureList;
    for (let i = 0; i < creatureList.length; i++) {
      let creature = creatureList[i];
      creature.LogicUpdate(frameId);
    }
    //同步刷怪管理器
    SpawnMonManager.Instance.LogicUpdate(frameId);

    // [PERF] Stamp the current logic frame on CreatureManager so the
    // spatial grid built inside FindUnitsInRange can detect when it's
    // stale and rebuild once per frame. Done AFTER the LogicUpdate loop
    // so the grid reflects post-movement positions for everything else
    // that runs this frame (bullets, skills, AoE damage ticks).
    CreatureManager.Instance.currentLogicFrame = frameId;

    // Determinism probe: broadcast (frame, seed, alive) to peer tabs in the
    // same browser via BroadcastChannel. The DesyncDetector logs [DESYNC]
    // on the first frame where any peer's seed disagrees with this client's.
    //
    // Master-switch gate: skip the alive-count loop AND the report() call
    // entirely when detection is off, so production pays nothing per frame
    // for this probe. (report() also self-gates internally; the outer check
    // avoids the O(creatures) walk in the first place.)
    if (DesyncDetector.enabled) {
      let aliveCount = 0;
      // [PERF] Ordered list — no per-frame allocation.
      let creatureListProbe = CreatureManager.Instance.orderedCreatureList;
      for (let i = 0; i < creatureListProbe.length; i++) {
        let c = creatureListProbe[i];
        if (c && !c.IsDeath) aliveCount++;
      }
      DesyncDetector.report(frameId, RandomUtil.seed, aliveCount, RandomUtil.cumulativeCalls, User.Instance?.room?.id ?? -1);
    }

    if(BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree){   //3v3
      //缓存帧数据
      // BattleData.cacheFrame(frameId);
      //（自己死亡/在血泉间隔15秒/同屏幕就自己一个人），缓存状态数据
      let isToEndCacheFrame = (frameId >= BattleGlobal.nextCacheStateFrameId);  //是否到达缓存状态帧
      if(isToEndCacheFrame){
        // let isCacheState = (BattleGlobal.isMyDeath || BattleGlobal.isEnemyTemyAllDeath || BattleGlobal.isHpBloodSpring);  //是否缓存状态
        let isCacheState = (BattleGlobal.isHpBloodSpring || !NetClient.Instance.connected);  //是否缓存状态
        if(!isCacheState){  //查看同屏是否就自己一个人
          let count = CharacterManager.Instance.getSameScreenHeroCount(this.currentCharacter);
          isCacheState = count < 2;
        }
        if (isCacheState) {
          let jgCacheFrame = MathUtil.secondToFrame(BattleGlobal.cacheStateJgTime);
          let div = Math.ceil(frameId / jgCacheFrame);
          BattleGlobal.nextCacheStateFrameId = div * jgCacheFrame; 
          // BattleGlobal.nextCacheStateFrameId = frameId + MathUtil.secondToFrame(BattleGlobal.cacheStateJgTime); 
          BattleData.cacheStateDate(frameId);
        }
      }
    }

    //播放战斗公共音效
    BattleGlobal.PlayBattleCommonSound(frameId);

    BattleData.handleFrameId = frameId;   //更新已经同步的帧
    BattleData.clientPredictionFrameHandles.remove(frameId);  //移除预测帧
    return HandlerFrameResult.Success;
    } finally {
      // [PERF Pkg-H] Close out the diagnostic timing for this frame on
      // every return path (success OR any early exit).
      LogicFrameDiagOpt.frameEnd();
    }
  }

  private creatureWorldPosition: Vec3 = new Vec3();
  private bulletWorldPosition: Vec3 = new Vec3();

  /**
   * 相机跟随主角
   */
  public CameraLookAtCharacter() {
    //摄像机跟随自己
    // console.log("===CameraLookAtCharacter 1===");
    if (this.currentCharacter && !this.currentCharacter.IsDeath) {
      // console.log("===CameraLookAtCharacter 2===");
      BattleGlobal.cameraOffsetAngle = this.cameraAngleOffset.y;
      //y轴旋转
      this.camera.setRotationFromEuler(this.cameraAngleOffset.x + BattleGlobal.cameraXAngleDiff, this.cameraAngleOffset.y + BattleGlobal.cameraYAngleDiff, this.cameraAngleOffset.z + BattleGlobal.cameraZAngleDiff);

      this.currentCharacter.node.parent.getWorldPosition(this.creatureWorldPosition);
      this.creatureWorldPosition.set(this.creatureWorldPosition.x + this.cameraDisOffset.x + BattleGlobal.cameraXDiff, this.currentCharacter.birthPosition.y + this.cameraDisOffset.y + BattleGlobal.cameraYDiff, this.creatureWorldPosition.z + this.cameraDisOffset.z + BattleGlobal.cameraZDiff);
      //相机位置     

      //======== iro block  start
      // this.camera.setWorldPosition(this.creatureWorldPosition);
      // // this.camera.getComponent(Camera).fov = BattleGlobal.cameraFov;
      // this.cameraComponent.camera.update();
      // // this.camera.setWorldPosition(this.camera.worldPosition.lerp(this.creatureWorldPosition, 0.2));

      // //相机和主角的距离
      // this.camCharDis = Vec3.distance(this.currentCharacter.node.worldPosition, this.camera.worldPosition);

      // if (BattleGlobal.fogIsOn) {
      //   let creatureMap = CreatureManager.Instance.creatureMap;
      //   let creatureData = creatureMap.data;
      //   for (let entityId in creatureData) {
      //       let creature = creatureMap.get(entityId) as Creature;
      //       // if(creature.battleAttribute.StealthCount > 0){  //查找目标，已经隐身
      //       //     continue;
      //       // }
      //       // let logicDis = Math.floor(MathUtil.GetDistance(creature.node.getWorldPosition().x, creature.node.getWorldPosition().z, this.camera.worldPosition.x, this.camera.worldPosition.z));
      //       let dis = Vec3.distance(creature.node.worldPosition, this.currentCharacter.node.worldPosition);

      //       if (dis > 9) {
      //         creature.node.active =false;            
      //       } else {
      //         creature.node.active = true;
      //       }
      //   }

      //   // this.MapLoL.children.forEach(pieceNode => {
      //   //   let dis = Vec3.distance(pieceNode., this.camera.worldPosition);
      //   //   console.log('map lol dis : ', dis);
      //   //   if (dis > 25) {
      //   //     pieceNode.active =false;            
      //   //   } else {
      //   //     pieceNode.active = true;
      //   //   }
      //   // })
      // }
      //======== iro block end

      if (BattleGlobal.cameraYDiff != 0) {
        let cameraPosTemp = new Vec3();
        this.camera.getWorldPosition(cameraPosTemp);
        cameraPosTemp.lerp(this.creatureWorldPosition, 0.1);
        this.camCharDis = Vec3.distance(this.currentCharacter.node.worldPosition, this.camera.worldPosition);
        this.SetCameraPosition(cameraPosTemp); // iro add
      } else {
        this.camCharDis = Vec3.distance(this.currentCharacter.node.worldPosition, this.camera.worldPosition);
        this.SetCameraPosition(this.creatureWorldPosition); // iro add
      }

      this.cameraComponent.camera.update();               // iro add

      
    }else{
      
    }
  }

  // public SetControlBullet(bulletNode : Node) {
  //   //console.log('control bullet error - SetControlBullet');

  //   this.currentCharacter.controlBullet = bulletNode;
  // }

  // public RemoveControlBullet() {
  //   //console.log('control bullet error - RemoveControlBullet');

  //   this.currentCharacter.controlBullet = null;
  // }

  public CameraStartLookingAtBullet() {
    //console.log('control bullet error - CameraStartLookingAtBullet');
    this.isLookAtBulletFlag = true;
    this.isLookAtCharacterFlag = false;
    EventManager.Instance.dispatch(EventType.OnControlBulletUpdate, [true]);
  }

  public CameraStopLookingAtBullet() {
    //console.log('control bullet error - CameraStopLookingAtBullet');
    if (!this.stopCameraLookAtBulletTimer) {
      let _this = this;
      this.stopCameraLookAtBulletTimer = setTimeout(() => {
        _this.stopCameraLookAtBulletTimer = null;
        this.isLookAtBulletFlag = false;
        this.isLookAtCharacterFlag = true;
        EventManager.Instance.dispatch(EventType.OnControlBulletUpdate, [false]);
      }, 2000);
    }
  }

  private stopCameraLookAtBulletTimer : any;

  
  public CameraLookAtBullet() {
    console.log('controlSkill camera look at bullet update');
    let bullet = this.currentCharacter.controlBullet;
    if (bullet) {
      // console.log("===CameraLookAtCharacter 2===");
      BattleGlobal.cameraOffsetAngle = this.cameraAngleOffset.y;
      //y轴旋转
      this.camera.setRotationFromEuler(this.cameraAngleOffset.x + BattleGlobal.cameraXAngleDiff, this.cameraAngleOffset.y + BattleGlobal.cameraYAngleDiff, this.cameraAngleOffset.z + BattleGlobal.cameraZAngleDiff);

      bullet.getWorldPosition(this.bulletWorldPosition);
      this.bulletWorldPosition.set(this.bulletWorldPosition.x + this.cameraDisOffset.x + BattleGlobal.cameraXDiff, this.bulletWorldPosition.y + this.cameraDisOffset.y + BattleGlobal.cameraYDiff, this.bulletWorldPosition.z + this.cameraDisOffset.z + BattleGlobal.cameraZDiff);

      if (BattleGlobal.IsPointInBattleField(this.bulletWorldPosition.x, this.bulletWorldPosition.z)) {

      } else {
        this.CameraStopLookingAtBullet();
        return;
      }

      // if (BattleGlobal.cameraYDiff != 0) {
      //   let cameraPosTemp = new Vec3();
      //   this.camera.getWorldPosition(cameraPosTemp);
      //   cameraPosTemp.lerp(this.creatureWorldPosition, 0.1);
      //   this.camCharDis = Vec3.distance(this.currentCharacter.node.worldPosition, this.camera.worldPosition);
      //   this.SetCameraPosition(cameraPosTemp); // iro add
      // } else {
      //   this.camCharDis = Vec3.distance(this.currentCharacter.node.worldPosition, this.camera.worldPosition);
        this.SetCameraPosition(this.bulletWorldPosition); // iro add
      // }
      this.cameraComponent.camera.update();               // iro add
    }else{
      console.log('controlskill error camera look at bullet err - controlBullet is null');
    }
  }
  // iro add
  public SetCameraPosition(pos: Vec3) {
    this.camera.setWorldPosition(pos);
    // this.camera.getComponent(Camera).fov = BattleGlobal.cameraFov;
    // this.camera.setWorldPosition(this.camera.worldPosition.lerp(this.creatureWorldPosition, 0.2));

    //相机和主角的距离

    if (BattleGlobal.fogIsOn) {
      let creatureMap = CreatureManager.Instance.creatureMap;
      let creatureData = creatureMap.data;
      for (let entityId in creatureData) {
          let creature = creatureMap.get(entityId) as Creature;
          // if(creature.battleAttribute.StealthCount > 0){  //查找目标，已经隐身
          //     continue;
          // }
          // let logicDis = Math.floor(MathUtil.GetDistance(creature.node.getWorldPosition().x, creature.node.getWorldPosition().z, this.camera.worldPosition.x, this.camera.worldPosition.z));
          // let dis = Vec3.distance(creature.node.worldPosition, pos);
          let dis = MathUtil.GetDistance(creature.node.worldPosition.x, creature.node.worldPosition.z, pos.x - this.cameraDisOffset.x, pos.z - this.cameraDisOffset.z);

          // console.log('dis : ' + dis);
          if (dis > 10) {
            creature.node.active =false;            
          } else {
            creature.node.active = true;
          }
      }
    }
  }

  // iro end

  private cameraPosTemp:Vec3 = new Vec3();
  /**
   * 相机跟随水晶
   */
  public GameOverCameraLookAtShuiJin() {
    //摄像机跟随水晶
    if (this.deathShuiJin) {
      BattleGlobal.cameraOffsetAngle = this.cameraAngleOffset.y;
      //y轴旋转
      this.camera.setRotationFromEuler(this.cameraAngleOffset.x, this.cameraAngleOffset.y, this.cameraAngleOffset.z);

      this.deathShuiJin.node.parent.getWorldPosition(this.creatureWorldPosition);
      this.creatureWorldPosition.set(this.creatureWorldPosition.x + this.cameraDisOffset.x, this.creatureWorldPosition.y + this.cameraDisOffset.y, this.creatureWorldPosition.z + this.cameraDisOffset.z);
      //相机位置=》插值      
      this.camera.getWorldPosition(this.cameraPosTemp);
      this.cameraPosTemp.lerp(this.creatureWorldPosition, 0.02)

      // this.camera.setWorldPosition(this.cameraPosTemp);  // iro block
      BattleManager.Instance.SetCameraPosition(this.cameraPosTemp); // iro add
    }
  }

  private myBattleItemTemp:Vec3 = new Vec3();

  update(dt: number) {

    this.ChasingFrame(dt * 1000);  //追帧
    //更新战斗存放道具节点
    if (this.currentCharacter) {     
      // this.MyBattleItemNode.setWorldPosition(this.MyBattleItemNode.worldPosition.lerp(this.currentCharacter.renderPosition, 0.1));
      Vec3.lerp(this.myBattleItemTemp, this.MyBattleItemNode.worldPosition, this.currentCharacter.renderPosition, 0.2);
      this.MyBattleItemNode.setWorldPosition(this.myBattleItemTemp);      
    }
    //生物管理器更新
    CreatureManager.Instance.update();
    // this.checkSocketState();

  }

  private uiNetReconnect: UINetReconnect;
  async checkSocketState() {
    if (Date.now() - BattleData.lastReceiveFrameTime > 200 && !BattleGlobal.isGameEndFlag && !BattleGlobal.isStandaloneFlag) {
      if (!this.uiNetReconnect || !this.uiNetReconnect.node || !this.uiNetReconnect.node.parent) {
        this.uiNetReconnect = await UIManager.Instance.show("UINetReconnect") as UINetReconnect;
        this.uiNetReconnect.SetContentAll('AAAA AAAAAAA.');
      }
    }else if (this.uiNetReconnect && this.uiNetReconnect.node && this.uiNetReconnect.node.parent) {
      this.uiNetReconnect.Close();
    }
  }

  lateUpdate(dt: number) {
    // console.log("===lateUpdate===" + BattleGlobal.battleMode + " : " + this.isLookAtCharacterFlag)
    if (BattleGlobal.isGameEndFlag) {  //游戏结束， 摄像机跟随水晶
      this.GameOverCameraLookAtShuiJin();
    }
    // Blocked by kky1106 origin code 
    // else if (BattleGlobal.battleMode == BattleMode.Battle && this.isLookAtCharacterFlag) {    //对局模式，摄像机跟随主角
    //   this.CameraLookAtCharacter();
    // }
    // ---end

    // Added by kky1106
    else if ((BattleGlobal.battleMode == BattleMode.Battle || BattleGlobal.battleMode == BattleMode.Live) && this.isLookAtCharacterFlag) {    //对局模式，摄像机跟随主角
      this.CameraLookAtCharacter();
    } else if(this.isLookAtBulletFlag) {
      this.CameraLookAtBullet();
    }
    // ---end

    //更新世界UI
    let uiWorldElementManager = UIWorldElementManager.Instance;
    if (uiWorldElementManager) {
      uiWorldElementManager.updateRendering();
    }

    // [PERF Pkg-L diag] Real-time on-screen overlay showing how many
    // creatures would be culled by Pkg-L's freeze predicate.
    //
    // The counter is INDEPENDENT of Creature.FREEZE_OFFSCREEN_ANIM:
    // it inspects the canonical cull predicate (`hpBarNode.active`)
    // rather than the runtime state of `animationController.enabled`.
    // Two reasons that matters:
    //   1. Lets the overlay produce meaningful counts even when the
    //      FREEZE flag is off (useful when toggling via the in-game
    //      perf panel — otherwise the overlay would report 0 culled
    //      because nothing has flipped the controller yet).
    //   2. Decouples diagnostic semantics from optimisation semantics.
    //      The overlay tells you "how many WOULD be culled"; the
    //      FREEZE flag controls "actually cull them".
    //
    // Update throttled to 10 Hz inside the overlay class so cost
    // is trivial.
    if (CullDiagOverlay.ENABLED) {
      const list = CreatureManager.Instance.orderedCreatureList;
      let rendered = 0;
      let culled = 0;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (!c) continue;
        // Use the same predicate Pkg-L uses inside Creature.update():
        // hpBarNode.active. Falls back to "rendered" when the node is
        // missing (early-spawn frames, or creature types like crystals
        // / towers that don't show an HP bar — they aren't subject to
        // the cull anyway).
        if (c.hpBarNode && !c.hpBarNode.active) {
          culled++;
        } else {
          rendered++;
        }
      }
      CullDiagOverlay.report(rendered, culled, rendered + culled);
    }
  }

  private lookBattleTeamInfoType: any = 'WhileBattle';  //查看战斗信息类型 'WhileBattle' 'GameOver'
  /**
   * 查看游戏对局
   * @param type 类型 'WhileBattle' 'GameOver'
   */
  public LookBattleTeamInfo(type: any) {
    this.lookBattleTeamInfoType = type;
    if (this.lookBattleTeamInfoType == 'GameOver') {  //游戏结算
      // NetClient.Instance.Connect(); //连接大厅服
    }
    BattleService.Instance.SendTeamInfoLook();   //查看队伍信息
  }

  /**
   * 查看队伍信息响应
   */
  private OnTeamInfoLook_UI() {
    this.GameOverHandle();
  }

  /**
  * 游戏结束处理
  */
  private async GameOverHandle() {
    if (this.lookBattleTeamInfoType == 'WhileBattle') {  //1、战绩
      BattleGlobal.getRecordData(1);
      this.uiBattle.uiGameAchievements.show(LookRecordType.LookRecord, User.Instance.user.id as number);
    } else {   //2、AAAA        
      BattleGlobal.getRecordData(2);  //获取战绩数据         
      let teamInfoVo = BattleGlobal.battleRecordData[0];
      let userInfoOtherDataMap = BattleGlobal.battleRecordData[1];

      let data = JSON.stringify(teamInfoVo);
      //rsa加密
      // data = EncryptUtil.RsaEncrypt(data);
      //aes加密
      data = EncryptUtil.AesEncrypt(data);

      //其它数据
      let otherData = JSON.stringify(userInfoOtherDataMap);
      //rsa加密
      // otherData = EncryptUtil.RsaEncrypt(otherData);
      //aes加密
      otherData = EncryptUtil.AesEncrypt(otherData);

      if (BattleGlobal.battleMode == BattleMode.Battle) {
        BattleService.Instance.SendGameOver();
        setTimeout(function () {
          RoomService.Instance.SendGameOver2(data, otherData);
        }, 200)
      }
      LocalStorageUtil.RemoveItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id);  //清除上一次的帧操作缓存  
      LocalStorageUtil.RemoveItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id);

      NetClientBattle.Instance.closeCurrentSocket();  //断开战斗服    
      console.log('游戏结算，断开战斗服=====')

      setTimeout(function(){
        if(BattleManager.Instance && BattleManager.Instance.uiBattle){
          BattleManager.Instance.uiBattle.uiGameEnd.open();
        }
      }, 3000)

      MatchService.Instance.ReleaseCharacRes(User.Instance.room);

    }
  }

  /**
   * 显示3d相机
   */
  public show3DCamera() {
    this.camera.active = true;
  }

  /**
   * 隐藏3d相机
   */
  public hide3DCamera() {
    this.camera.active = false;
  }

  private OnMyDeathUI(){
    this.MyBattleItemNode.removeAllChildren();
  }

  async OnForceGameOver() {
    LocalStorageUtil.RemoveItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id);  //清除上一次的帧操作缓存  
    LocalStorageUtil.RemoveItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id);

    NetClientBattle.Instance.closeCurrentSocket();  //断开战斗服    
    console.log('AA AA AAA=====')

    // setTimeout(function(){
    //   if(BattleManager.Instance && BattleManager.Instance.uiBattle){
    //     BattleManager.Instance.uiBattle.uiGameEnd.open();
    //   }
    // }, 3000)

    MatchService.Instance.ReleaseCharacRes(User.Instance.room);
    User.Instance.room = null;

    MessageBox.Show('AAA AAA AAAA AAA AAAAA.');
    let confirmObj = await MessageBox.Show('AAA AAA AAAA AAA AAAAA.');
    let timer = setTimeout(() => {
      director.loadScene('UIMain');
    }, 10000);
    EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, function () {
        director.loadScene('UIMain');
        clearTimeout(timer);
    }, confirmObj);

  }


  public onDestroy() {
    console.log('BattleManager onDestroy')
    EventManager.Instance.removeAll(this);
    clearInterval(this.timer);
    clearInterval(this.recProTimer);
    clearInterval(this.recordUserTimer);
    clearInterval(this.fastestTimer);
    clearInterval(this.handleFrameTimer)
    this.Clear();
    // [PERF Pkg-F] Restore native resolution so post-battle UI / menus
    // render at sharp native scale again.
    RenderScaleOpt.reset();
    // [PERF Pkg-H] Auto-download the diagnostic JSON snapshot (no-op
    // unless Pkg-H is enabled and AUTO_SAVE_ON_BATTLE_END is true).
    LogicFrameDiagOpt.onBattleEnd();
    BattleManager.Instance = null;
  }
}