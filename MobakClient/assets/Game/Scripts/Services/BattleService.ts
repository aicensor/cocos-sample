import { LogUtil } from "../Log/LogUtil";
import proto from '../../Proto/proto.js';
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { SocketConst } from "../Network/SocketConst";
import { User } from "../Models/User";
import { director } from "cc";
import { TipsManager } from "../UI/TipsManager";
import { NetClientBattle } from "../Network/Battle/NetClientBattle";
import { Util } from "../Utils/Util";
import { DataUtil } from "../Utils/DataUtil";
import { ChatManager } from "../Managers/ChatManager";
import { CharacterManager } from "../UI/Battle/Managers/CharacterManager";
import { BattleManager } from "../UI/Battle/Managers/BattleManager";
import { Constant } from "../../../Scripts/Utils/Constant";
import { HashMap } from "../../../Scripts/Utils/HashMap";
import { BattleGlobal } from "../UI/Battle/Utils/BattleGlobal";

export class BattleService {
    public static Instance: BattleService = new BattleService();

    public Init() {
        EventManager.Instance.addListener(EventType.OnAuthenticationFailRes, this.OnAuthenticationFailRes, this)
        EventManager.Instance.addListener(EventType.OnChatRes2, this.OnChatRes2, this)
        EventManager.Instance.addListener(EventType.OnTeamInfoLookRes2, this.OnTeamInfoLookRes2, this)
        EventManager.Instance.addListener(EventType.OnHeartBeatRes2, this.OnHeartBeatRes2, this)
    }

    /**
     * 发送帧操作
     */
    public SendFrameHandle(frameHandle: proto.BattleMessage.FrameHandle): void {
        // LogUtil.log("SendFrameHandle",frameHandle);
        let userId = User.Instance.user.id;
        let message = new proto.BattleMessage.NetMessageRequest();
        message.frameHandle = frameHandle;
        // request.frameHandle.userId=userId;
        message.userId = userId;
        NetClientBattle.Instance.SendMessage(message);
    }


    /**
     * 发送进度转发
     */
    public SendPercentForward(percent: number): void {
        //console.log("SendPercentForward percent=" + percent);
        let userId = User.Instance.user.id;

        let message = new proto.BattleMessage.NetMessageRequest();
        message.percentForward = new proto.BattleMessage.PercentForward();
        message.percentForward.userId = userId;
        message.percentForward.percent = percent;
        message.userId = userId;

        // //console.log('request='+JSON.stringify(request))
        NetClientBattle.Instance.SendMessage(message);
    }


    /**
   * 发送游戏结束
   */
    public SendGameOver(): void {
        LogUtil.log("SendGameOver");
        let userId = User.Instance.user.id;
        let message = new proto.BattleMessage.NetMessageRequest();
        message.gameOverReq = new proto.BattleMessage.GameOverRequest();
        message.userId = userId;
        NetClientBattle.Instance.SendMessage(message);
    }

    /**
     * 发送补帧请求
     */
    public SendRepairFrame(startFrame: number, endFrame: number): void {
        // LogUtil.log("SendRepairFrame");
        let userId = User.Instance.user.id;
        let message = new proto.BattleMessage.NetMessageRequest();
        message.repairFrameReq = new proto.BattleMessage.RepairFrameRequest();
        message.repairFrameReq.startFrame = startFrame;
        message.repairFrameReq.endFrame = endFrame;
        message.userId = userId;
        NetClientBattle.Instance.SendMessage(message);
    }

    /**
     * 记录用户请求
     */
    public SendRecordUser() {
        //console.log('SendRecordUser')
        let message = new proto.BattleMessage.NetMessageRequest();
        message.userId = User.Instance.user.id;
        NetClientBattle.Instance.SendMessage(message);
    }

    /**
     * 发送开始战斗请求
     */
    public SendStartBattle(): void {
        //console.log('SendStartBattle')
        let message = new proto.BattleMessage.NetMessageRequest();
        message.startBattleReq = new proto.BattleMessage.StartBattleRequest();
        message.userId = User.Instance.user.id;
        NetClientBattle.Instance.SendMessage(message);
    }

    /**
     * 设置token请求
     */
    public SendSetTokenRequest(): void {
        //console.log('SendSetTokenRequest token=' + Constant.token)
        let message = new proto.BattleMessage.NetMessageRequest();
        message.userId = User.Instance.user.id;
        message.setTokenReq = new proto.BattleMessage.SetTokenRequest();
        message.setTokenReq.token = Constant.token;
        NetClientBattle.Instance.SendMessage(message);
    }

    private invalidResponseCount: number = 0;   //无效响应次数
    /**
     * 鉴权失败响应
     * @param param 
     */
    private OnAuthenticationFailRes(param: any) {
        let response = param[0];
        if(BattleGlobal.playingMethod == Constant.PlayingMethod.OnlineBattle){     //大乱斗，测试先退出效验
          return;
        }
        // //console.log('鉴权失败响应=' + JSON.stringify(response))
        if (response.authType == proto.BattleMessage.AuthType.IllegalRequest) {   //非法请求
            this.ReLogin('非法请求，请重新登录');
        } else if (response.authType == proto.BattleMessage.AuthType.TokenInvalid) {   //token无效
            if (this.invalidResponseCount == 3) {
                this.invalidResponseCount = 0;
                this.ReLogin('token无效，请重新登录');
                return;
            }
            this.SendSetTokenRequest();
            this.invalidResponseCount++;
        } else if (response.authType == proto.BattleMessage.AuthType.GameTimeOutOver) {   //游戏超时结束
            this.ReLogin('游戏超时结束', false);
        }
    }

    /**
     * 重新登录
     * @param msg 
     */
    private ReLogin(msg: string, isTimeout: boolean = true) {
        if (isTimeout) {
            TipsManager.Instance.showTips(msg);
            let this_ = this;
            setTimeout(function () {
                Util.ReLogin();
            }, 1000)
        } else {
            TipsManager.Instance.showTips(msg);
            Util.ReLogin();
        }
    }

    /**
    * 上传比分请求
    */
    public SendUploadBiFen(biFen: string): void {
        // LogUtil.log("SendUploadBiFen");
        let message = new proto.BattleMessage.NetMessageRequest();
        message.userId = User.Instance.user.id;
        message.uploadBiFenReq2 = new proto.BattleMessage.UploadBiFenRequest();
        message.uploadBiFenReq2.biFen = biFen;
        NetClientBattle.Instance.SendMessage(message);
    }

    /**
    * 发送聊天
    */
    public SendChat(chatChannel: proto.BattleMessage.ChatChannel, msg: string, chatRoomType: number, fanWeiType: proto.BattleMessage.FanWeiType, toId:number = null/*,toName?:string, toLevel?:number, toCCharacterId?:number*/): void {
        let message = new proto.BattleMessage.NetMessageRequest();
        message.userId = User.Instance.user.id;
        message.chatReq2 = new proto.BattleMessage.ChatRequest();
        message.chatReq2.chatMessage = new proto.BattleMessage.ChatMessage();
        message.chatReq2.chatMessage.chatChannel = chatChannel;
        message.chatReq2.chatMessage.fromId = User.Instance.user.id;
        message.chatReq2.chatMessage.fromName = User.Instance.user.nickname;
        message.chatReq2.chatMessage.fromLevel = User.Instance.user.character.level;
        message.chatReq2.chatMessage.fromCCharacterId = User.Instance.user.character.cid;
        message.chatReq2.chatMessage.chatRoomType = chatRoomType;
        if(toId !== null || toId !== undefined) {
            message.chatReq2.chatMessage.toId=toId;
        }
        
        // message.chatReq2.chatMessage.toName=toName;
        // message.chatReq2.chatMessage.toLevel=toLevel;
        // message.chatReq2.chatMessage.toCCharacterId=toCCharacterId;
        message.chatReq2.chatMessage.fanWeiType = fanWeiType;
        let array = [];
        array.push(msg);
        message.chatReq2.chatMessage.msg = array;
        NetClientBattle.Instance.SendMessage(message);
    }

    /**
     * 消息响应
     * @param param 
     */
    private OnChatRes2(param: any) {
        let response = param[0];
        console.log("OnChatRes2", response);
        if (response.result == Constant.Result.Success) {
            ChatManager.Instance.AddMessages(proto.BattleMessage.ChatChannel.RoomChat, response.roomMessages);
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
    }

    /**
    * 请求退出直播
    */
    public SendOutLive(): void {
        LogUtil.log("SendOutLive");
        let message = new proto.BattleMessage.NetMessageRequest();
        message.userId = User.Instance.user.id;
        message.outLiveReq2 = new proto.BattleMessage.OutLiveRequest();
        NetClientBattle.Instance.SendMessage(message);
    }

    private timer = null;
    /**
     * 请求队伍信息查看
     */
    public SendTeamInfoLook(): void {
        clearInterval(this.timer);

        //console.log("请求队伍信息查看");
        let message  = new proto.BattleMessage.NetMessageRequest();
        message.userId = User.Instance.user.id;
        message.teamInfoLookReq2 = new proto.BattleMessage.TeamInfoLookRequest();
        NetClientBattle.Instance.SendMessage(message);
        
        let this_ = this;
        this.timer = setInterval(function () {
          this_.SendTeamInfoLook();
        }, 1500);        
    }

    /**
     * 响应队伍信息查看
     */
    private OnTeamInfoLookRes2(param: any) {
        let response = param[0];
        clearInterval(this.timer);       

        //console.log("响应队伍信息查看", response);
        let teamInfoList = response.teamInfos || [];
        //转换成map
        let teamInfoMap = new HashMap();
        for (let i = 0; i < teamInfoList.length; i++) {
            let teamInfo = teamInfoList[i];
            teamInfoMap.put(teamInfo.userId, teamInfo);
        }

        //更新战绩数值
        // let characterList = CharacterManager.Instance.characterList;
        // for (let j = 0; j < characterList.length; j++) {
        //     let characterObj = characterList[j];
        //     let teamInfo = teamInfoMap.get(characterObj.user.id);
        //     characterObj.user.barrageCount = teamInfo ? (teamInfo.barrageCount || 0) : 0;
        // }
        //user里面没有barrageCount这个属性

        EventManager.Instance.dispatch(EventType.OnTeamInfoLook_UI);
    }

    private heartBeatRequestTime:number = 0;
    /**
     * 请求心跳
     */
    public SendHeartBeat(): void {
        // //console.log('HeartBeatRequest send ping')
        this.heartBeatRequestTime = new Date().getTime();
        let message = new proto.BattleMessage.NetMessageRequest();
        message.userId = User.Instance.user.id;
        message.heartBeatReq = new proto.BattleMessage.HeartBeatRequest();
        NetClientBattle.Instance.SendMessage(message);
    }

    private OnHeartBeatRes2(param: any) {
        // let response = param[0];
        // //console.log('HeartBeatRequest ping')
        let ms = new Date().getTime() - this.heartBeatRequestTime;
        //console.log('OnHeartBeatRes2 ping ms=' + ms)
        if(BattleManager.Instance && BattleManager.Instance.uiBattle){
           BattleManager.Instance.uiBattle.updatePingTime(ms);
        }
    }

    /**
     * 发送命令
     * @param mingLingNum  命令号 
     * @param haoDeUserId 好的用户id
     */
    public SendMingLing(mingLingNum: number, haoDeUserId: number) {
        this.SendChat(proto.BattleMessage.ChatChannel.RoomChat, (mingLingNum + ""), Constant.ChatRoomType.Game_, proto.BattleMessage.FanWeiType.Team);
    }

    /**
     * 发送生物点击命令
     * @param entityId 
     */
    public SendCreatureClick(entityId: number) {
        this.SendChat(proto.BattleMessage.ChatChannel.RoomChat, '[creatureClick]' + entityId, Constant.ChatRoomType.Game_, proto.BattleMessage.FanWeiType.Team)
    }


}