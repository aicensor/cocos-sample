
import { _decorator, Component, Node, instantiate, input, Vec2, Vec3, Label, SpriteFrame, Sprite, RichText, Prefab, view, math, director, UITransform, Input, Size, find, sys, screen, EditBox, EventKeyboard, KeyCode, Color, Animation } from 'cc';
import { EventManager } from '../Common/Event/EventManager';
import proto from '../../../Proto/proto.js';
import { OptType } from './enums/OptType';
import { BattleService } from '../../Services/BattleService';
import { NetConfig } from '../../Network/NetConfig';
import { EventType } from '../Common/Event/EventType';
import { LogUtil } from '../../Log/LogUtil';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { TeamType2 } from './enums/TeamType2';
import { MathUtil } from '../../Utils/MathUtil';
import { BattleManager } from './Managers/BattleManager';
import { LocalStorageUtil } from '../../Utils/LocalStorageUtil';
import { BattleGlobal } from './Utils/BattleGlobal';
import { BattleMode } from './enums/BattleMode';
import { ChatManager } from '../../Managers/ChatManager';
import { UILiveMsg } from './UILiveMsg';
import { RandomUtil } from "./Utils/RandomUtil";
import { UIGameAchievements } from './UI/UIGameAchievements';
import { BattleData } from './Utils/BattleData';
import { UIMingLingTips } from './UI/UIMingLingTips';
import { NodeTipsManager } from '../Common/NodeTipsManager';
import { WindosAni } from '../Common/enums/WindosAni';
import { UILabelSetData } from '../Common/UILabelSetData';
import { UIKillTips } from './UI/UIKillTips';
import { Creature } from './Enities/Creature';
import { UIEnterGameLoad } from '../Match/UIEnterGameLoad';
import { UIGameEnd } from './UI/UIGameEnd';
import { UISkillDataSet } from './UI/UISkillDataSet';
import { UIReturnCity } from './UI/ReturnCity/UIReturnCity';
import { DateUtil } from '../../Utils/DateUtil';
import { UIMinimapManager } from './Minimap/UIMinimapManager';
import { TipsManager } from '../TipsManager';
import { Constant } from '../../../../Scripts/Utils/Constant';
import { UIChatReW } from '../Chat/UIChatReW';
import { CharacterManager } from './Managers/CharacterManager';
import { UIBattleShop } from '../Shop/UIBattleShop';
import { UserService } from '../../Services/UserService';
import { findOptimalPath, isSegCrossCollider } from './Utils/FindAIOptimalPathUtil';
import { AIHeroDefault } from './AI/AIHeroDefault';
import { LogicRenderConvert } from './Utils/LogicRenderConvert';
const { ccclass, property } = _decorator;

@ccclass('UIBattle')
export class UIBattle extends Component {

    @property([Node])
    public controlActiveNodeArr = [];   //控制显示、隐藏节点
    @property([Node])
    public controlActiveNodeLiveArr = [];   //控制直播显示、隐藏节点

    @property(Label)
    public FenSiCountLabel: Label = null;   //粉丝数量
    @property([SpriteFrame])
    public networkSpriteFrameArr: Array<SpriteFrame> = [];    //网络图片集合
    @property(Sprite)
    public networkSprite: Sprite = null;    //网络图片
    @property(Label)
    public networkLabel: Label = null;  //网络文本
    @property(Label)
    public gameTimeLable: Label = null;  //游戏时间
    @property(Label)
    public fpsLabel: Label = null;  //fps文本
    @property(Node)
    public ChatUI: Node = null;  //对局聊天ui
    @property(Node)
    public LiveChatUI: Node = null;  //观看直播聊天ui
    @property(Sprite)
    public chatBtnSprite: Sprite = null;    //聊天按钮
    @property(RichText)
    public myChatLastRichText: RichText = null;  //我方最后一次消息
    @property(Prefab)
    public uiLiveMsg: Prefab = null;

    @property(Label)
    public handleFrameLabel: Label = null;  //已经处理的帧
    @property(Label)
    public blueBiFenLabel: Label = null;   //蓝队比分
    @property(Label)
    public redBiFenLabel: Label = null;   //红队比分
    @property(UIGameAchievements)
    public uiGameAchievements: UIGameAchievements = null;
    @property(Label)
    public logLabel: Label = null;  //日志标签
    @property(UILabelSetData)
    public achievementStrUILabelSetData: UILabelSetData = null;  //收益数据
    @property(RichText)
    public mainQuestsRichText: RichText = null;  //主线任务描述
    @property(Node)
    public mingLingUI: Node = null;  //命令UI
    @property(UIMingLingTips)
    public uiMingLingTips: UIMingLingTips = null;  //命令提示UI
    @property(UILabelSetData)
    public gongGaoUILabelSetData: UILabelSetData = null;  //公告数据
    @property(UIKillTips)
    public uiKillTips: UIKillTips = null;   //击杀提示UI
    @property(UIEnterGameLoad)
    public uiEnterGameLoad: UIEnterGameLoad = null;   //进入游戏加载页
    @property(UIGameEnd)
    public uiGameEnd: UIGameEnd = null;   //游戏结束
    @property(Label)
    public jiShaCountLabel: Label = null;  //击杀数量
    @property(Label)
    public siWangCountLabel: Label = null;  //死亡数量
    @property(Label)
    public zhuGongCountLabel: Label = null;  //助攻数量
    @property(Label)
    public bossKillShowTipsLabel: Label = null;  //boss击杀提示

    // @property(UISkillDataSet)
    // public uiSkillDataSet: UISkillDataSet = null;

    @property(UIReturnCity)
    public uiReturnCity: UIReturnCity = null;
    @property(Node)
    public battleUI: Node = null;

    @property(Node)
    public backUI: Node = null;  //退出游戏UI

    @property(SpriteFrame)
    public chatBtnCloseSpriteFrame: SpriteFrame = null;    //聊天按钮关闭图片
    private chatBtnDefaultSpriteFrame: SpriteFrame = null;  //聊天按钮默认图片

    private startMoveVec2 = new Vec2();   //开始移动点位置
    private currentMoveVec2 = new Vec2();   //当前移动点位置
    private isMoveFlag = false;  //是否移动
    private moveTime: number = 0;  //移动时间
    public isEndFlag = false;  //是否结束点击
    private frameJgSs: number = 0;  //两帧间隔秒数
    private totalCostTime: number = 0;  //两帧间隔秒数
    private liveMsgPoolList: Array<Node> = []; //直播消息缓存池
    private windowSize: math.Size = null as unknown as math.Size;
    private moveLiveMsgList: Array<Node> = [];    //移动直播消息集合
    private gameTime: number = 0;  //游戏时长
    private gameTimeAdd: number = 0;  //游戏时长累计
    private currentSize:Size = new Size();
    private camera:Node = null;

    private mChatDataList: any = null;

    @property(Prefab)
    private uiChatReWPrefab = null as Prefab;

    @property(Node)
    public overBattleLimitTimeNode: Node = null;

    @property(UIBattleShop)
    public uiBattleShop: UIBattleShop;

    @property(Label)
    public coinLabel: Label;

    @property(Node)
    public TestRunTime: Node = null;  //退出游戏UI

    @property(Label)
    public RoomIdLabel:Label;

    @property(Node)
    public minimapNode:Node;

    @property(EditBox)
    public desPosNodeEditBox : EditBox;

    @property(Node)
    public specialEffectNode : Node;


    onEnable() {
        this.backUI.active = true;

        // if(BattleManager.Instance?.currentCharacter){
            if(BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree && !Constant.IsTestHeroMode){     //3v3
                this.uiEnterGameLoad.open();
            }else if(BattleGlobal.playingMethod == Constant.PlayingMethod.OnlineBattle){     //大乱斗
                this.uiEnterGameLoad.close();
            }
            
            if(!Constant.isOnline){
                this.backUI.active = true;
            }
        // }
        
    }

    /**
     * 是否打开进入游戏加载页
     */
    public isOpenUIEnterGameLoad(): boolean {
        return this.uiEnterGameLoad?.node.active;
    }


    start() {
        this.camera = BattleManager.Instance.camera;
        this.bossKillShowTipsLabel.node.active = false;
        // this.windowSize = view.getCanvasSize();     // iro block to get rid of warning
        this.windowSize = screen.windowSize.clone();    // iro add

        if (BattleGlobal.battleMode == BattleMode.Battle) {    //对局模式
            // this.FenSiCountLabel.node.active = true;
            this.networkSprite.node.active = true;
            this.networkLabel.node.active = true;
            this.fpsLabel.node.active = true;
        } else if (BattleGlobal.battleMode == BattleMode.Live) {  //观看直播模式
            // this.FenSiCountLabel.node.active = false;
            this.networkSprite.node.active = false;
            this.networkLabel.node.active = false;
            this.fpsLabel.node.active = false;
        }

        // for (let i = 0; i < this.controlActiveNodeArr.length; i++) {
        //     let node = this.controlActiveNodeArr[i] as Node;
        //     if (BattleGlobal.battleMode == BattleMode.Battle) {    //对局模式
        //         node.active = true;
        //     } else if (BattleGlobal.battleMode == BattleMode.Live) {  //观看直播模式
        //         node.active = false;
        //     }
        // }

        // for (let i = 0; i < this.controlActiveNodeLiveArr.length; i++) {
        //     let node = this.controlActiveNodeLiveArr[i] as Node;
        //     if (BattleGlobal.battleMode == BattleMode.Battle) {    //对局模式
        //         node.active = false;
        //     } else if (BattleGlobal.battleMode == BattleMode.Live) {  //观看直播模式
        //         node.active = true;
        //     }
        // }

        this.LoadList(); 

        input.on(Input.EventType.TOUCH_START, this.OnTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);

        // if (Constant.IsTestHeroMode) {
        //     input.on(Input.EventType.KEY_DOWN, this.keyDown, this)
        //     input.on(Input.EventType.KEY_UP, this.keyUp, this)
        // }

        EventManager.Instance.addListener(EventType.OnUserInfoRes, this.OnUserInfoRes, this);
        EventManager.Instance.addListener(EventType.OnClickQuickMessage, this.OnChatClick, this);
        EventManager.Instance.addListener(EventType.OnMingLingMsg, this.OnMingLingMsg, this);
        EventManager.Instance.addListener(EventType.OnOverBattleLimitTimeRes, this.OnOverBattleLimitTimeRes, this);


        //我方消息与粉丝消息
        this.ChatUI.active = false;
        this.LiveChatUI.active = false;
        this.uiMingLingTips.node.active = false;
        this.chatBtnSprite.node.on(Input.EventType.TOUCH_END, this.OnChatClick, this);
        this.chatBtnDefaultSpriteFrame = this.chatBtnSprite.spriteFrame;  //聊天按钮默认图片

        //更新我方最后一次消息
        EventManager.Instance.addListener(EventType.OnChat_UI, this.OnChat_UI, this);
        this.updateMyChatLastRichText();

        //收益数据
        EventManager.Instance.addListener(EventType.OnAchievementStrChange, this.OnAchievementStrChange, this);

        EventManager.Instance.addListener(EventType.OnOutLiveRes2, this.OnOutLiveRes2, this)
        let this_ = this;
        // setInterval(function(){
        //     this_.ShowGonGaoContent(['麒麟出现！'])
        // },10000)

        this.currentSize = view.getVisibleSize();
        this.overBattleLimitTimeNode.active = false;

        if (this.TestRunTime) {
            this.TestRunTime.active = Constant.IS_CONNECT_TO_LOCAL_SERVER;
        }
        // this.LvTest.active = Constant.IS_CONNECT_TO_LOCAL_SERVER;
        if (this.RoomIdLabel) {
            this.RoomIdLabel.string = 'AAA : ' + User?.Instance?.room?.roomId + ''
        }
    }

    // public keyDown() {

    // }
    // public keyUp(event: EventKeyboard) {
    //     let char = String.fromCharCode(event.keyCode);
    //     let isCanDown: boolean = false;
    //     if (event.keyCode == KeyCode.SPACE) {
    //         this.OnClickRefreshSkillBtn();
    //     }
    //     if (event.keyCode == KeyCode.TAB) {
    //         this.OnClickLvUpTest();
    //     }
    //     if (event.keyCode == KeyCode.KEY_P) {
    //         this.OnSkillDataSetTest();
    //     }
    //     if (event.keyCode == KeyCode.KEY_K) {
    //         this.OnClickKeyK();
    //     }
    //     if (event.keyCode == KeyCode.KEY_J) {
    //         this.OnClickKeyJ();
    //     }
    //     if (event.keyCode == KeyCode.KEY_L) {
    //         this.OnClickKeyL();
    //     }
    // }
    // OnClickKeyI() {

    // }
    // OnClickKeyK() {
        
    // }
    // OnClickKeyJ() {
        
    // }
    // OnClickKeyL() {
        
    // }
    // public OnClickRefreshSkillBtn() {
    //     let skills = BattleManager.Instance.currentCharacter.SkillMgr.Skills;
    //     for (let i = 0; i < skills.length; i++) {
    //         const skill = skills[i];
    //         skill.cd = 0;
    //     }
    // }
    // public OnClickLvUpTest() {
    //     BattleManager.Instance.currentCharacter.LevelMgr.addExp(3000);
    // }



    /**
     * 显示击杀boss提示
     * @param tips 提示
     */
    public ShowKillBossTips(tips:string){
      this.bossKillShowTipsLabel.string = tips;
      this.bossKillShowTipsLabel.node.active = true;  
      let this_ = this;
      setTimeout(function(){
        this_.bossKillShowTipsLabel.node.active = false;  
      }, 5000)
    }


    private LoadList(): void{
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);
        this.mChatDataList = chatDataList;
    }


    /**
     * 显示击杀提示
     * @param killCreature 击杀者
     * @param KilledCreature 被击杀者
     */
    public ShowKillTips(killCreature: Creature, KilledCreature: Creature) {
        // //console.log('ShowKillTips===========')
        //显示击杀者和被击杀者的弹窗
        if (!Constant.IsTestHeroMode) {
            NodeTipsManager.Instance.openNodeTips(this.uiKillTips.node, 2500, WindosAni.None, WindosAni.None, this.uiKillTips, [killCreature.entityId, KilledCreature.entityId, killCreature.lianXuRenTou, KilledCreature.lianXuRenTou]);
        }
    }

    /**
     * 收益改变
     * @param param 
     */
    private OnAchievementStrChange(param: any) {
        // //console.log('OnAchievementStrChange', param)
        // NodeTipsManager.Instance.openNodeTips(this.achievementStrUILabelSetData.node, 3000, WindosAni.None, WindosAni.None, this.achievementStrUILabelSetData, param);
    }

    /**
     * 显示公告信息
     * @param content 内容
     */
    public ShowGonGaoContent(content: any) {
        NodeTipsManager.Instance.openNodeTips(this.gongGaoUILabelSetData.node, 2000, WindosAni.flicker, WindosAni.None, this.gongGaoUILabelSetData, [content]);
    }

    /**
     * 收到消息更新
     * @param param 
     */
    private OnChat_UI(param: any) {
        let channel = param[0] as proto.BattleMessage.ChatChannel;
        if (channel == proto.BattleMessage.ChatChannel.RoomChat) {  //房间
            this.updateMyChatLastRichText();
            this.updateLiveChatLastMsg();
        }
    }

    /**
     * 更新我方最后一次消息
     */
    private updateMyChatLastRichText() {
        let len = ChatManager.Instance.gameMessages.length;
        if (len > 0) {
            let start = len < 5 ? 0 : len - 5;
            let msg = '';
            for (let i = start; i < len; i++) {
                let tempMessage = '';
                let chatMessage = ChatManager.Instance.gameMessages[i];
                for (let j = 0; j < chatMessage.msg?.length; j++) {
                    if (this.mChatDataList[chatMessage.msg[j] - 1] == null || this.mChatDataList[chatMessage.msg[j] - 1 ].content == null) {
                        continue;
                    }
                    const element = this.mChatDataList[chatMessage.msg[j] - 1 ].content;
                    tempMessage += element;
                    
                }
                msg += '<color=#36DA3B>'+ chatMessage.fromName + ": " +'</color>'+ tempMessage + '\n';
            }
            this.myChatLastRichText.string = msg;
        }
    }

    /**
     * 更新直播最后一次消息
     */
    private updateLiveChatLastMsg() {
        let len = ChatManager.Instance.liveMessages.length;
        if (len > 0) {
            let chatMessage = ChatManager.Instance.liveMessages[len - 1];
            let liveMsgStr = BattleGlobal.getBattleMsgContent(chatMessage, 50, 1);
            let node: Node = null;
            if (this.liveMsgPoolList.length > 0) {
                node = this.liveMsgPoolList.shift()
                //console.log('缓存取，剩余len=' + this.liveMsgPoolList.length)
            } else {
                node = instantiate(this.uiLiveMsg)
            }
            //设置内容
            let uiLiveMsg = node.getComponent(UILiveMsg);
            uiLiveMsg.Text = liveMsgStr;
            let heightRange = this.windowSize.height / 2 - 30;  //高度正负范围随机
            uiLiveMsg.richText.node.setPosition(this.windowSize.width / 2, RandomUtil.limit2(0, heightRange), 0);
            //console.log('直播消息 pos=' + uiLiveMsg.richText.node.position)
            director.getScene()?.addChild(node);
            this.moveLiveMsgList.push(node);
        }
    }

    /**
     * 点击聊天
     */
    private OnChatClick() {
        if (BattleGlobal.battleMode == BattleMode.Battle) {    //对局模式
            this.ChatUI.active = !this.ChatUI.active;
            this.chatBtnSprite.spriteFrame = this.ChatUI.active ? this.chatBtnCloseSpriteFrame : this.chatBtnDefaultSpriteFrame;
            this.uiMingLingTips.node.active = false;
            // let this_ = this;
            // let childNode = this.node.getChildByName("UIChatReW");
            // if(childNode == null) {
            //     var uiChatReWPrefab = instantiate(this.uiChatReWPrefab);
            //     if(uiChatReWPrefab != null){    
            //     var parent = find("UIBattle");
            //     parent.addChild(uiChatReWPrefab);
            //     uiChatReWPrefab.active = true;
            //     uiChatReWPrefab.setPosition(0, 0);
            //     var script = uiChatReWPrefab.getComponent("UIChatReW") as UIChatReW;
            //     // script.init(this.mChatString.string, (chatString: string, chatIdArray: []) => {
            //     //     uiChatReWPrefab.parent = null;
            //     //     uiChatReWPrefab = null;
            //     //     this_.mChatString.string = chatString;
            //     //     this_.mMessageIdArray = chatIdArray;
            //     // });
            //     }
            // } else {
            //     childNode.active = true;
            // }
        } else if (BattleGlobal.battleMode == BattleMode.Live) {  //观看直播模式
            this.LiveChatUI.active = !this.LiveChatUI.active;
        }
    }

    /**
     * 更新ping
     * @param pingTime 
     */
    public updatePingTime(pingTime: number) {
        this.networkLabel.string = pingTime + 'ms';
        //设置图标
        let index = 0;
        if (pingTime < 80) {
            index = 5;
        } else if (pingTime >= 80 && pingTime < 90) {
            index = 4;
        } else if (pingTime >= 90 && pingTime < 100) {
            index = 3;
        } else if (pingTime >= 100 && pingTime < 110) {
            index = 2;
        } else if (pingTime >= 110 && pingTime < 120) {
            index = 1;
        } else if (pingTime >= 120) {
            index = 0;
        }
        this.networkSprite.spriteFrame = this.networkSpriteFrameArr[index];
        // //console.log('ping=' + pingTime)
    }

    /**
     * 更新fps
     */
    private updateFrameTime() {
        let frameJgMs = this.frameJgSs * 1000 / 60;
        let fps = Math.floor(1000 / frameJgMs);
        fps = fps > 60 ? 60 : fps;
        this.fpsLabel.string = 'FPS:' + fps;
        // //console.log('帧率两帧间隔毫秒='+frameJgMs)
    }

    /**
     * 用户信息响应
     */
    private OnUserInfoRes(param: any) {
        let response = param[0];
        // this.FenSiCountLabel.string = '观看人数:' + (response.liveFenSiCount || 0);
    }
    private touchTempVec2 = new Vec2();
    private newCameraWorldPosition:Vec3 = new Vec3();

    /**
     * 触摸开始
     */
    private OnTouchStart(e) {
        console.log("===OnTouchStart===")
        this.ChatUI.active = false;
        this.chatBtnSprite.spriteFrame = this.ChatUI.active ? this.chatBtnCloseSpriteFrame : this.chatBtnDefaultSpriteFrame;
        this.uiMingLingTips.node.active = false;
        if(BattleGlobal.isTouchSkillBtnFlag || BattleGlobal.isGameEndFlag || BattleManager.Instance.isLookAtBulletFlag){
            return;
        }
        e.getUIStartLocation(this.touchTempVec2);  //开始移动点
        if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动无效
            return;
        }
        this.startMoveVec2.set(this.touchTempVec2.x, this.touchTempVec2.y);
        this.camera.getWorldPosition(this.newCameraWorldPosition);
        this.isEndFlag = false;
    }

    /**
     * 触摸移动
     */
    private OnTouchMove(e) {
        this.ChatUI.active = false;
        this.chatBtnSprite.spriteFrame = this.ChatUI.active ? this.chatBtnCloseSpriteFrame : this.chatBtnDefaultSpriteFrame;
        if(!BattleManager.Instance.currentCharacter)return; // Added by kky1106

        if(BattleGlobal.isTouchSkillBtnFlag || BattleGlobal.isGameEndFlag || this.isEndFlag || BattleManager.Instance.isLookAtBulletFlag){
            return;
        }
        // if (BattleGlobal.battleMode != BattleMode.Live) {  //非观看直播模式
        //     return;
        // }
        e.getUIStartLocation(this.touchTempVec2);  

        if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动无效
            return;
        }
        // this.currentMoveVec2.set(this.touchTempVec2.x, this.touchTempVec2.y);
        e.getUILocation(this.currentMoveVec2);   //当前移动点

        //控制按钮移动位置
        let len=MathUtil.GetDistance(this.startMoveVec2.x, this.startMoveVec2.y, this.currentMoveVec2.x, this.currentMoveVec2.y);
        if (len <= 4) {  //没有移动
            return;
        }
        this.isMoveFlag = true;  //移动了
        this.isEndFlag = false;
        BattleManager.Instance.isLookAtCharacterFlag = false;

        this.moveTime = new Date().getTime();
        
        let angle = Math.round(MathUtil.GetAngle(this.currentMoveVec2.y - this.startMoveVec2.y, this.currentMoveVec2.x - this.startMoveVec2.x));
        let teamType2 = BattleManager.Instance.currentCharacter.teamType2;
        angle = BattleGlobal.AngleHandle(-angle); 
        let rockerSpeedVo = DataManager.Instance.rockerSpeeds[angle];
        if (!rockerSpeedVo) {
          //console.log('rockerSpeedVo不存在!' + '===' + angle)
          return;
        }
        let cameraPos = this.newCameraWorldPosition;
        let speed: number = 20;
        let vx = cameraPos.x + ((teamType2 == TeamType2.Blue ? -1 : -1) * (rockerSpeedVo.x * 0.001) * speed);
        let vz = cameraPos.z + ((teamType2 == TeamType2.Blue ? -1 : -1) * (rockerSpeedVo.y * 0.001) * speed);
        // // camera.setWorldPosition(vx, cameraPos.y, vz);
        // let radian = Math.PI * -45 / 180.0;

        // let xDiff = vx + 591;

        // let X = xDiff * Math.cos(radian) + vz * Math.sin(radian);
        // let Z = -xDiff * Math.sin(radian) + vz * Math.cos(radian);

        // console.log('vx : ', vx, 'vz : ', vz, ' angle : ', angle, ' X : ', X, ' Z : ', Z);
        this.startMoveVec2.set(this.currentMoveVec2.x, this.currentMoveVec2.y);

        // if (X < BattleGlobal.maxCameraXPos && X > BattleGlobal.minCameraXPos && Z < BattleGlobal.maxCameraZPos && Z > BattleGlobal.minCameraZPos) {

        // } else {
        //     return;
        // }
        if (!BattleGlobal.IsPointInBattleField(vx, vz)) {
            return;     
        }
        this.newCameraWorldPosition.set(vx, cameraPos.y, vz);


        UIMinimapManager.Instance.moveCameraUpdateKuangPos(this.camera);  //更新小地图框
    }

    /**
     * 触摸结束
     */
    private OnTouchEnd(e) {
        if(BattleGlobal.isTouchSkillBtnFlag || BattleGlobal.isGameEndFlag || BattleManager.Instance.isLookAtBulletFlag){
            return;
        }
        e.getUIStartLocation(this.touchTempVec2);  
        if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动无效
            return;
        }
        this.isEndFlag = true;
        UIMinimapManager.Instance.hideKuang();  //隐藏框
        this.ChatUI.active = false;
        this.chatBtnSprite.spriteFrame = this.ChatUI.active ? this.chatBtnCloseSpriteFrame : this.chatBtnDefaultSpriteFrame;
        this.mingLingUI.active = false;
    }
    private updateIndex: number = 0;   //控制更新频率
    private cameraPosTemp:Vec3 = new Vec3();
    update(dt: number) {
        if(!BattleManager.Instance){
            return;
        }
        let currentCharacter = BattleManager.Instance.currentCharacter;
        if (!currentCharacter) {
            return;
        }
        this.frameJgSs += dt;
        this.updateIndex++;
        if (this.updateIndex % 10 == 0) {
            this.jiShaCountLabel.string = currentCharacter.renTou + '';
            this.siWangCountLabel.string = currentCharacter.zhenWang + '';
            this.zhuGongCountLabel.string = currentCharacter.zhuGong + '';

            //更新比分
            this.blueBiFenLabel.string = BattleGlobal.BlueScore + '';
            this.redBiFenLabel.string = BattleGlobal.RedScore + '';

            this.logLabel.string = BattleGlobal.logStr;
            //更新时间
            this.gameTimeLable.string = DateUtil.convertSecondsToMS(BattleData.newFrameId * NetConfig.frameTime / 1000);
            this.coinLabel.string = UserService.Instance.numformat(Math.ceil(BattleManager.Instance.currentCharacter.CoinMgr.getCoin() as number)) + '';
        }
        if (this.updateIndex % 60 == 0) {
            //更新fps
            this.updateFrameTime();
            this.totalCostTime += this.frameJgSs;
            this.frameJgSs = 0;
        }

        // if (this.updateIndex % 1000 == 0) {
        //     // sys.localStorage.setitem('frame analyze - ' + sys.now(), 'total frame : ' + this.updateIndex + ' total cost time : ' + this.totalCostTime );
        //     LocalStorageUtil.SetItem('frame analyze - ' + DateUtil.getDate(sys.now()), 'total frame : ' + this.updateIndex + '  total cost time : ' + this.totalCostTime)
        // }
        // this.handleFrameLabel.string = '帧数：' + BattleData.handleFrameId;

        // this.gameTimeAdd += dt;
        // let seconds = this.gameTimeAdd % 1000;
        // if (seconds >= 1) {
        //     this.gameTime += seconds;
        //     this.gameTimeLable.string = DateUtil.convertSecondsToMS(this.gameTime);
        //     this.gameTimeAdd = 0
        // }

        
        
        
        if(this.isMoveFlag){
            //摄像机结束移动
          if (currentCharacter.IsDeath || this.isEndFlag) {            
            this.isEndFlag = false;
            this.isMoveFlag = false;
            BattleManager.Instance.isLookAtCharacterFlag = true;
            UIMinimapManager.Instance.hideKuang();  //隐藏框
          }else{
            this.camera.getWorldPosition(this.cameraPosTemp);
            this.cameraPosTemp.lerp(this.newCameraWorldPosition, 0.1)
            // this.camera.setWorldPosition(this.cameraPosTemp);   // iro blcok
            BattleManager.Instance.SetCameraPosition(this.cameraPosTemp);   // iro add
          }
        }

        //移动直播消息
        if (this.moveLiveMsgList.length > 0) {
            for (let i = 0; i < this.moveLiveMsgList.length; i++) {
                let node = this.moveLiveMsgList[i];
                let richTextNode = node.getComponent(UILiveMsg).richText.node;
                let richTextWidth = richTextNode.getComponent(UITransform).contentSize.width;  //文字宽

                let pos = richTextNode.position;
                let x = pos.x - 1;
                richTextNode.setPosition(x, pos.y, pos.z);
                if (x < -(this.windowSize.width / 2) - richTextWidth) {  //超出屏幕
                    //console.log('超出屏幕移除，文本宽=' + richTextWidth)
                    director.getScene()?.removeChild(node);
                    this.liveMsgPoolList.push(node);  //回收对象池
                    this.moveLiveMsgList.splice(i, 1);
                }
            }
        }
    }


    onDestroy() {
      EventManager.Instance.removeAll(this);
      input.off(Input.EventType.TOUCH_START, this.OnTouchStart, this);
      input.off(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
      input.off(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
      input.off(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);
    //   this.uiBattleShop.close();
    }


    /**
     * 打印结果
     */
    public OnClickPrintResult() {
        let allFrameHandlesStr = LocalStorageUtil.GetItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id);
        console.log("===============battledata allframehandes start\n\n\n\n");
        console.log(JSON.stringify(BattleData.allFrameHandles));
        console.log("===============battledata allframehandes end\n\n\n\n");

        let characterList = CharacterManager.Instance.characterList;
        for(let i=0; i < characterList.length; i++){
            let c = characterList[i];
            c.attributes.printTest();
        }
    }

    /**
     * 点击更多
     */
    public async OnClickMore() {
        //console.log('OnClickMore')
        BattleManager.Instance.LookBattleTeamInfo('WhileBattle');
    }

    /**
     * 点击退出
     */
    public async OnClickBack() {
        //console.log('OnClickBack')
        if (BattleGlobal.battleMode == BattleMode.Battle) {    //对局模式
          if(BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree){     //3v3
            //以下为对局退出测试代码
            let currentCharacter = BattleManager.Instance.currentCharacter;
            let blueGameIsVictory:boolean = currentCharacter.teamType2 != TeamType2.Blue;
            BattleData.frameHandle.opt=OptType.handGameOver;
            BattleData.frameHandle.optValue1 = User.Instance.user.id as number;
            BattleData.frameHandle.optValue2 = blueGameIsVictory ? TeamType2.Blue : TeamType2.Red;
            // End the match locally as well. The frame-handle opt above sends a
            // deferred handGameOver to the server, but for the desync-testing
            // setup the server side may not round-trip it. Calling GameOver
            // here makes the back button reliably end the game on this client.
            BattleGlobal.GameOver(blueGameIsVictory);
          }else if(BattleGlobal.playingMethod == Constant.PlayingMethod.OnlineBattle){     //大乱斗
            console.log('clear the local frame cache4---------------------')

            LocalStorageUtil.RemoveItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id);
            LocalStorageUtil.RemoveItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id);
            director.loadScene('UIMain');
          }            
        } else if (BattleGlobal.battleMode == BattleMode.Live) {  //观看直播模式，追帧
            BattleService.Instance.SendOutLive();
        }
    }
    /**
     * 退出直播响应
     * @param param 
     */
    private OnOutLiveRes2(param: any) {
        let response = param[0];
        LogUtil.log("OnOutLiveRes2", response);
        director.loadScene('UIMain');
    }

    /**
     * 点击命令快捷方式图标
     */
    private OnMingLingQuickClick() {
        this.mingLingUI.active = !this.mingLingUI.active;
    }


    /**
     * 点击命令按钮
     */
    private OnMingLingBtnClick(param: any, customEventData: any) {
        //console.log(customEventData)
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);
        this.mingLingUI.active = false;
        if (customEventData == 5) {  //关闭
            return;
        }
        BattleService.Instance.SendMingLing(chatDataList.length + Constant.EMOTICON_COUNT + parseInt(customEventData), 0);
    }

    /**
     * 响应命令消息
     */
    private OnMingLingMsg(param: any) {
        //console.log('OnMingLingMsg', param)
        let fromId = param[0];
        let msg = param[1];
        // let msgArr = msg.split(',') as Array<string>;
        // // //console.log('AddMessages msgArr=', msgArr)
        let mingLing: string = '';
        // let userIdStr: string = '';
        // if (msgArr.length > 0) {
        //     mingLing = msgArr[0].replace('[mingling]', '');
        // }
        // if (msgArr.length > 1) {
        //     userIdStr = msgArr[1];
        // }
        // //console.log('mingLing=' + mingLing + ',userIdStr=' + userIdStr)
        if (msg) {  //收到好的响应
            //console.log('OnMingLingMsg========' + userIdStr)
            let flag = this.uiMingLingTips.addHaoDeUserId(msg, fromId);
            if (flag) {  //添加成功更新存活时间
                NodeTipsManager.Instance.ResetSurvivalTime();
            }
        } else {
            //console.log('OnMingLingMsg========2222222')
            NodeTipsManager.Instance.openNodeTips(this.uiMingLingTips.node, 2000, WindosAni.None, WindosAni.None, this.uiMingLingTips, [fromId, mingLing]);
        }
    }


    /**
     * 点击掉血测试
     */
    public OnShedBloodClick() {
        BattleData.frameHandle.opt = OptType.ShedBlood;
        BattleData.frameHandle.optValue1 = 50;
    }

    /**
     * 点击人头复活测试
     */
    public OnResuClick() {
        BattleData.frameHandle.opt = OptType.ResuRenTou;
    }

    /**
     * 技能数据设置测试
     */
    // public OnSkillDataSetTest() {
    //     if (this.uiSkillDataSet.isActive()) {
    //         this.uiSkillDataSet.hide();
    //     } else {
    //         this.uiSkillDataSet.show();
    //     }
    // }

     /**
     * 点击立即复活
     */
    public OnLjResuClick() {
        let currentCharacter = BattleManager.Instance.currentCharacter;
        //console.log('OnLjResuClick resuCount='+currentCharacter.resuCoinCount)
        if(currentCharacter.resuCoinCount > 0){
            BattleData.frameHandle.opt = OptType.LjResu;
        }else{
            TipsManager.Instance.showTips("AAAA AAAA.");
        }
    }


    public OnClickTestButton() {
        BattleManager.Instance.currentCharacter.LevelMgr.addExp(100);
    }

    public OnOverBattleLimitTimeRes() {
        let countDownTime = 30;
        let this_ = this;
        if(!BattleGlobal.isGameEndFlag && this_.overBattleLimitTimeNode) {
            this_.overBattleLimitTimeNode.active = true;
            this_.overBattleLimitTimeNode.getChildByName('GameOverByBattleLimitTimeLabel').getComponent(Label).string = '';
            // TipsManager.Instance.showTips('AAAAAAA AAAAAAA.');
            let timer = setInterval(function() {
                // if (countDownTime == 10 || countDownTime == 5  || countDownTime == 3  || countDownTime == 2  || countDownTime == 1) {
                    let str = countDownTime + 'AA AAA AAA AAA.';
                    if(this_.overBattleLimitTimeNode) {
                        this_.overBattleLimitTimeNode.getChildByName('GameOverByBattleLimitTimeLabel').getComponent(Label).string = str;
                    }
                    // TipsManager.Instance.showTips(countDownTime + 'AA AAA AAAAA.');
                // }
                countDownTime--;
                if (countDownTime == -1) {
                    clearInterval(timer);
                    this_.overBattleLimitTimeNode.getChildByName('GameOverByBattleLimitTimeLabel').getComponent(Label).string = 'AAAAAAA AAAAAAA.';
                    let blueTeamIsVictory = BattleGlobal.BlueScore >= BattleGlobal.RedScore ? true : false;
                    BattleGlobal.GameOver(blueTeamIsVictory);
                }
            }, 1000)
        }
    }

    public OnClickShopButton() {
        // input.off(Input.EventType.TOUCH_START, this.OnTouchStart, this);
        // input.off(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
        // input.off(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
        // input.off(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);
        this.uiBattleShop.node.active = true;
    }
    public OnClickCloseShopButton() {
        // input.on(Input.EventType.TOUCH_START, this.OnTouchStart, this);
        // input.on(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
        // input.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
        // input.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);
        this.uiBattleShop.node.active = false;
    }

    private isShowBigMap = true;
    public OnClickMinimapPlus() {
        let mapPos;
        this.minimapNode.getWorldPosition(mapPos);
        console.log(mapPos);
        if (this.isShowBigMap) {
            this.isShowBigMap = false;
            this.minimapNode.scale = new Vec3(2, 2, 2);
            this.minimapNode.setPosition(new Vec3(-500, -90, 0));
            // this.minimapNode.setWorldPosition(new Vec3(-500, -90, 0));
        } else {
            this.minimapNode.scale = new Vec3(1, 1, 1);
            // this.minimapNode.setWorldPosition(new Vec3(-580, 20, 0));
            this.minimapNode.setPosition(new Vec3(-580, 20, 0));

            this.isShowBigMap = true;
        }
    }

    OnClickFindPathwayBtn() {
        let id = this.desPosNodeEditBox.string;
        let allPathNodes = BattleManager.Instance.PathwayNodes;

        console.log(' edit box id : ', id);
        let desNodeName = 'Trigger-' + id.toString().padStart(3, "0");

        let startPos = new Vec3();
        BattleManager.Instance.currentCharacter.node.getParent().getWorldPosition(startPos);
        let endPos = new Vec3();
        allPathNodes.getChildByName(desNodeName).getWorldPosition(endPos);
        // LogicRenderConvert.RenderToLogic_Vec3(startPos);
        // LogicRenderConvert.RenderToLogic_Vec3(endPos);
        let startPosVec2 = new Vec2(startPos.x, startPos.z);
        let endPosVec2 = new Vec2(endPos.x, endPos.z);




        let pathIds = [];

        console.log("is collider : ", isSegCrossCollider(startPosVec2, endPosVec2));
        pathIds = findOptimalPath(startPos, endPos);
        if (pathIds.length != 0) {
            let aiHeroScript = BattleManager.Instance.currentCharacter.AI.ai as AIHeroDefault;
            let pathNodes = [];
            pathIds.forEach(id => {
                if (id == -1) { // last destination, it is not path way node
                    let desNode = new Node();
                    desNode.setWorldPosition(endPos);
                    pathNodes.push(desNode);
                } else {
                    let pathNodeName = 'Trigger-' + id.toString().padStart(3, "0");   // 1 -> 001, 21 -> 021, 105 -> 105
                    pathNodes.push(allPathNodes.getChildByName(pathNodeName));
                }
            });
            aiHeroScript.InitOptimalPath(pathNodes);

        } else {
            // TipsManager.Instance.showTips('AAA AAAA.');
        }
    }

    public showSpecialEffect(colorInfo : string, animClipName : string) {
        if (!this.specialEffectNode) {
            console.error('special effect node in UIBattle is null');
            return;
        }
        console.log('show special effect');
        if (!colorInfo) colorInfo = '#FF000096';
        let shownColor = new Color().fromHEX(colorInfo);
        this.specialEffectNode.getComponent(Sprite).color = shownColor;

        this.specialEffectNode.getComponent(Animation).play(animClipName)
        this.specialEffectNode.active = true;
    }

    public hideSpecialEffect() {
        if (!this.specialEffectNode) {
            console.error('special effect node in UIBattle is null');
            return;
        }
        console.log('hide special effect');

        this.specialEffectNode.active = false;
    }

    
}
