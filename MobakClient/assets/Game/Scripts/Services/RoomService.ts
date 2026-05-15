import { LogUtil } from "../Log/LogUtil";
import proto from '../../Proto/proto.js';
import { NetClient } from "../Network/NetClient";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { SocketConst } from "../Network/SocketConst";
import { User } from "../Models/User";
import { director, sys, System } from "cc";
import { TipsManager } from "../UI/TipsManager";
import { RandomUtil } from "../UI/Battle/Utils/RandomUtil";
import { DesyncDetector } from "../UI/Battle/Utils/DesyncDetector";
import { LocalStorageUtil } from "../Utils/LocalStorageUtil";
import { BattleMode } from "../UI/Battle/enums/BattleMode";
import { BattleGlobal } from "../UI/Battle/Utils/BattleGlobal";
import { CharacterManager } from "../UI/Battle/Managers/CharacterManager";
import { MatchService } from "./MatchService";
import { Util } from "../Utils/Util";
import { ChatService } from "./ChatService";
import { ChatManager } from "../Managers/ChatManager";
import { UIManager } from "../../../Scripts/UI/Common/UIManager";
import { Constant } from "../../../Scripts/Utils/Constant";
import { HashMap } from "../../../Scripts/Utils/HashMap";

export class RoomService {

    public static Instance: RoomService = new RoomService();

    public Init() {
        EventManager.Instance.addListener(EventType.OnMyRoom, this.OnMyRoom, this)
        EventManager.Instance.addListener(EventType.OnInviteResponse, this.OnInviteResponse, this)
        // EventManager.Instance.addListener(EventType.OnInviteRequest, this.OnInviteRequest, this)
        EventManager.Instance.addListener(EventType.OnKickOut, this.OnKickOut, this)
        EventManager.Instance.addListener(EventType.OnRoomStartGame, this.OnRoomStartGame, this)
        EventManager.Instance.addListener(EventType.OnNickNameSearch, this.OnNickNameSearch, this)
        EventManager.Instance.addListener(EventType.OnAddRoomRequest, this.OnAddRoomRequest, this)
        EventManager.Instance.addListener(EventType.OnAddRoomResponse, this.OnAddRoomResponse, this)
        EventManager.Instance.addListener(EventType.OnOutRoom, this.OnOutRoom, this)
        EventManager.Instance.addListener(EventType.OnAddLiveResponse, this.OnAddLiveResponse, this)
        EventManager.Instance.addListener(EventType.OnValidateOpenRoom, this.OnValidateOpenRoom, this)
        EventManager.Instance.addListener(EventType.OnTeamInfoLook, this.OnTeamInfoLook, this)
        
    }

    /**
     * 请求我的房间
     */
    public SendMyRoom(type: number, roomTypeId: number): void {
        LogUtil.log("SendMyRoom");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.myRoomReq = new proto.Message.MyRoomRequest();
        message.Request.myRoomReq.type = type;
        message.Request.myRoomReq.roomTypeId = roomTypeId;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 我的房间响应
     */
    private OnMyRoom(param: any): void {
        let response = param[0] as proto.Message.MyRoomResponse;

        // LogUtil.log("OnMyRoom:{0}", response.room);

        // Blocked by kky1106
        //每次登录 或者 新加入房间 初始化聊天信息
        if (!User.Instance.room) {
            ChatManager.Instance.ClearRoomChatMsg();
            EventManager.Instance.dispatch(EventType.OnChat_UI, proto.Message.ChatChannel.RoomChat);

            // let myList = response.room.my as unknown as Array<proto.Message.NRoomUser> || [];
            // for (let i = 0; i < myList.length; i++) {
            //     if (response.room.userId == myList[i].user.id) {
            //         // ChatManager.Instance.AddRoomChatMsg("AAAA!", myList[i]);
            //         EventManager.Instance.dispatch(EventType.OnChat_UI, proto.Message.ChatChannel.RoomChat);
            //     }
            // }
        }
        // ---end
        
        User.Instance.room = response.room;
        EventManager.Instance.dispatch(EventType.OnMyRoom_UI, response.room);
    }

    /**
     * 发送邀请请求
     */
    public SendInviteRequest(toUserId: number, teamType: proto.Message.TeamType): void {
        
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.inviteReq = new proto.Message.InviteRequest();
        // message.Request.inviteReq.fromUserId = User.Instance.user.id;
        // message.Request.inviteReq.fromNickName = User.Instance.user.nickname;
        message.Request.inviteReq.toUserId = toUserId;        
        message.Request.inviteReq.teamType = teamType;        
        // message.Request.inviteReq.roomId = User.Instance.room.roomId;

        LogUtil.log("===SendInviteRequest===" + JSON.stringify(message.Request.inviteReq));
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 发送邀请响应
     */
    public SendInviteResponse(accept: boolean, inviteRequest: proto.Message.InviteRequest): void {
        LogUtil.log("SendInviteResponse");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.inviteRes = new proto.Message.InviteResponse();
        message.Request.inviteRes.result = accept ? Constant.Result.Success : Constant.Result.Failed;
        message.Request.inviteRes.errormsg = '';
        message.Request.inviteRes.inviteRequest = inviteRequest;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 收到邀请请求
     */
    private async OnInviteRequest(param: any) {
        let request = param[0] as proto.Message.InviteRequest;
        LogUtil.log("OnInviteRequest", request);
        if(sys.localStorage.getItem("invitationReceive")) {
            let confirmObj = await MessageBox.Show(request.fromNickName + "AAA AAA AAAAAAA?", "AAAA", MessageBoxType.Confirm, "AA", "AA");
            let this_ = this;
            EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, function () {
                this_.SendInviteResponse(true, request);
            }, confirmObj);
            EventManager.Instance.addListener(EventType.UIMessageBox_OnClickNo, function () {
                this_.SendInviteResponse(false, request);
            }, confirmObj);
        }
        
    }

    /**
     * 收到邀请响应
     */
    private OnInviteResponse(param: any): void {
        let response = param[0] as proto.Message.InviteResponse;
        LogUtil.log("OnInviteResponse:{0}{1}", response.result, response.errormsg);
        TipsManager.Instance.showTips(response.errormsg);
        if (response.result == Constant.Result.Success) {
            //被邀请者是当前用户
            if (response.inviteRequest.toUserId == User.Instance.user.id) {
                // UIManager.Instance.show("UIRoom");
            } else {
                EventManager.Instance.dispatch(EventType.OnMyRoom_RefreshUI);
            }
        }
    }

    /**
     * 踢出请求
     */
    public SendKickOut(userId: number): void {
        LogUtil.log("SendKickOut");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.kickOutReq = new proto.Message.KickOutRequest();
        message.Request.kickOutReq.userId = userId;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 踢出响应
     */
    private OnKickOut(param: any): void {
        let response = param[0] as proto.Message.KickOutResponse;
        LogUtil.log("OnKickOut:{0}{1}", response.result, response.errormsg);
        TipsManager.Instance.showTips(response.errormsg);
    }

    /**
     * 开始游戏请求
     */
    public SendRoomStartGame(): void {
        LogUtil.log("SendRoomStartGame");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.roomStartGameReq = new proto.Message.RoomStartGameRequest();
        message.Request.roomStartGameReq.isMatchOther = true;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 开始游戏响应
     */
    public async OnRoomStartGame(param: any): Promise<void> {
        let response = param[0] as proto.Message.RoomStartGameResponse;
        LogUtil.log("OnRoomStartGame{0}{1}：", response.result, response.errormsg);
        if (response.result == Constant.Result.Success) {
            EventManager.Instance.dispatch(EventType.OnRoomStartGame_UI, response);
            await MatchService.Instance.OpenUIRoomMatchWait();
        } else {
            TipsManager.Instance.showTips(response.errormsg);
            //房间不存在了，缓存还在，请求强制刷新房间
            if (response.result == 2) {
                EventManager.Instance.dispatch(EventType.OnMyRoom_ForceRefreshUI);
            }
        }
    }

    /**
     * 昵称搜索请求
     */
    public SendNickNameSearch(nickName?: string): void {
        LogUtil.log("SendNickNameSearch");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.nickNameSearchReq = new proto.Message.NickNameSearchRequest();
        message.Request.nickNameSearchReq.nickName = nickName;
        NetClient.Instance.SendMessage(message);
    }

    /**
    * 昵称搜索响应
    */
    public OnNickNameSearch(param: any): void {
        let response = param[0] as proto.Message.NickNameSearchResponse;
        LogUtil.log("===OnNickNameSearch===", param);
        EventManager.Instance.dispatch(EventType.OnNickNameSearch_UI, response.roomUser);
    }

    /**
     * 发送加入房间请求
     */
    public SendAddRoomRequest(roomId: number): void {
        LogUtil.log("SendAddRoomRequest");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.addRoomReq = new proto.Message.AddRoomRequest();
        message.Request.addRoomReq.roomId = roomId;
        message.Request.addRoomReq.fromUserId = User.Instance.user.id;
        message.Request.addRoomReq.fromNickName = User.Instance.user.nickname;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 发送加入房间响应
     */
    public SendAddRoomResponse(accept: boolean, teamType: proto.Message.TeamType, addRoomRequest: proto.Message.AddRoomRequest): void {
        LogUtil.log("SendAddRoomResponse");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.addRoomRes = new proto.Message.AddRoomResponse();
        message.Request.addRoomRes.result = accept ? Constant.Result.Success : Constant.Result.Failed;
        message.Request.addRoomRes.errormsg = '';
        message.Request.addRoomRes.teamType = teamType;
        message.Request.addRoomRes.addRoomRequest = addRoomRequest;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 收到加入房间请求
     */
    private async OnAddRoomRequest(param: any) {
        let request = param[0] as proto.Message.AddRoomRequest;
        // LogUtil.log("OnAddRoomRequest", request);
        let confirmObj = await MessageBox.Show(request.fromNickName + "AAAA AAAAAAA?", "AAA", MessageBoxType.Confirm, "AA", "AA");
        let this_ = this;
        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, async () => {
            if (Util.roomModeType == 0) {  //常规对局
                this_.SendAddRoomResponse(true, proto.Message.TeamType.My, request)
            } else {  //自由对局
                let teamConfirmObj = await MessageBox.Show(request.fromNickName + "AAA AA AAAAAA！", "AAA", MessageBoxType.Confirm, "AA", "AA");
                EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, () => {
                    this_.SendAddRoomResponse(true, proto.Message.TeamType.My, request)
                }, teamConfirmObj);
                EventManager.Instance.addListener(EventType.UIMessageBox_OnClickNo, () => {
                    this_.SendAddRoomResponse(true, proto.Message.TeamType.Enemy, request)
                }, teamConfirmObj);
            }
        }, confirmObj);
        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickNo, async () => {
            this_.SendAddRoomResponse(false, proto.Message.TeamType.My, request)
        }, confirmObj);
    }


    /**
     * 收到加入房间响应
     */
    private OnAddRoomResponse(param: any): void {
        let response = param[0] as proto.Message.AddRoomResponse;
        LogUtil.log("OnAddRoomResponse:{0}{1}", response.result, response.errormsg);
        //召集如果过期, 那么点进去可以给进入自己的房间
        if (response.errormsg == 'NotFoundRoom') {
            UIManager.Instance.Close("UIChat");
            // UIManager.Instance.show("UIRoom");
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
        if (response.result == Constant.Result.Success) {
            //加入者是当前用户
            if (response.addRoomRequest.fromUserId == User.Instance.user.id) {
                UIManager.Instance.Close("UIChat");
                // UIManager.Instance.show("UIRoom");
            } else {
                EventManager.Instance.dispatch(EventType.OnMyRoom_RefreshUI);
            }
        }
    }

    /**
     * 退出房间请求
     */
    public SendOutRoom(): void {
        LogUtil.log("SendOutRoom");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.outRoomReq = new proto.Message.OutRoomRequest();
        NetClient.Instance.SendMessage(message);
    }

    /**
     * AAAAA
     */
    public OnOutRoom(param: any): void {
        let response = param[0] as proto.Message.OutRoomResponse;
        LogUtil.log("OnOutRoom{0}{1}：", response.result, response.errormsg);
        TipsManager.Instance.showTips(response.errormsg);
    }

    /**
     * 请求游戏结束
     */
    public SendGameOver2(data: string, otherData: string): void {
        // LogUtil.log("SendGameOver2 data="+data);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.gameOver2Req = new proto.Message.GameOver2Request();
        message.Request.gameOver2Req.data = data;
        message.Request.gameOver2Req.otherData = otherData;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 上传比分请求
     */
    public SendUploadBiFen(biFen: string): void {
        // LogUtil.log("SendUploadBiFen");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.uploadBiFenReq = new proto.Message.UploadBiFenRequest();
        message.Request.uploadBiFenReq.biFen = biFen;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 进入直播请求
     */
    public SendAddLive(targetUserId: number): void {
        LogUtil.log("SendAddLive");
        BattleGlobal.targetLiveUserId = targetUserId;
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.addLiveReq = new proto.Message.AddLiveRequest();
        message.Request.addLiveReq.userId = targetUserId;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 收到进入直播响应
     */
    private OnAddLiveResponse(param: any): void {
        let response = param[0] as proto.Message.AddLiveResponse;
        console.log("===OnAddLiveResponse:{0}{1}", response.result, response.errormsg);
        TipsManager.Instance.showTips(response.errormsg);
        if (response.result == Constant.Result.Success) {  //进入直播房间
            LocalStorageUtil.RemoveItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id);
            LocalStorageUtil.RemoveItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id);
            
            BattleGlobal.battleMode = BattleMode.Live; 
            

            User.Instance.room = response.room;
            BattleGlobal.targetLiveUserId = User.Instance.room.my[0].user.id;
            console.log("===OnAddLiveResponse 1===" + BattleGlobal.targetLiveUserId);

            // [DESYNC-TEST] Entering a live (spectator) room is also a
            // "new match" from this client's perspective. Clear any stale
            // desync detector state from a previous match before reseeding.
            DesyncDetector.clear();
            RandomUtil.seed = response.room.randomSeed;   //设置战斗随机数种子
            RandomUtil.cumulativeCalls = 0;                // diagnostic counter resets with seed
            RandomUtil.rngTrace = [];                      // [DESYNC-TEST] reset RNG trace per match
            console.log(`[SEED-INIT] source=AddLiveResponse roomId=${response.room.id} userId=${User.Instance.user?.id} randomSeed=${response.room.randomSeed}`);
            BattleGlobal.playingMethod = Constant.PlayingMethod.ThreeVsThree;   //设置玩法
            // Util.ToBattleScene(); //跳转到战斗服

            Constant.existMatch = Constant.MatchState.New;
            console.log("===OnAddLiveResponse 2===" + Constant.preLoadEnd);
            if(!Constant.preLoadEnd){

                EventManager.Instance.dispatch(EventType.OnUserLoginSuccess);
            }else{
                Util.ToBattleScene();
            }
        }
    }

    /**
     * 请求效验是否可以开房间
     */
    public SendValidateOpenRoom(): void {
        LogUtil.log("SendValidateOpenRoom");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.validateOpenRoomReq = new proto.Message.ValidateOpenRoomRequest();
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 效验是否可以开房间响应
     */
    private OnValidateOpenRoom(param: any): void {
        let response = param[0] as proto.Message.ValidateOpenRoomResponse;
        LogUtil.log("OnValidateOpenRoom:{0}", response);
        if (response.result == Constant.Result.Success) {
            // UIManager.Instance.show("UIRoom");
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
    }

    /**
     * 请求队伍信息查看
     */
    public SendTeamInfoLook(): void {
        LogUtil.log("SendTeamInfoLook");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.teamInfoLookReq = new proto.Message.TeamInfoLookRequest();
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 队伍信息查看响应
     */
    private OnTeamInfoLook(param: any): void {
        let response = param[0] as proto.Message.TeamInfoLookResponse;
        LogUtil.log("OnTeamInfoLook:{0}", response);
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
        //     characterObj.user.barrageCount = teamInfo ? teamInfo.barrageCount : 0;
        // }
        //user里面没有barrageCount这个属性

        EventManager.Instance.dispatch(EventType.OnTeamInfoLook_UI);

    }

    /**
    * 请求退出直播
    */
    public SendOutLive(): void {
        LogUtil.log("SendOutLive");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.outLiveReq = new proto.Message.OutLiveRequest();
        NetClient.Instance.SendMessage(message);
    }

    // added by vincent at 22/10/2025
    public SendReadyStatus(isReady: boolean): void {
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.readyFlagChangeReq = new proto.Message.ReadyFlagChangeRequest();
        message.Request.readyFlagChangeReq.isReady = isReady;
        NetClient.Instance.SendMessage(message);

        LogUtil.log("===SendReadyStatus===", message);
    }

    // Added by kky1106
    public getRoomType(roomTypeId: number){
        let roomType;
        let roomTypeMap = Constant.mRoomTypesMap[Constant.mPlayMode];
        for(let i = 0; i < roomTypeMap.length; i++){
            let roomTypeList = roomTypeMap[i];
            for(let j = 0; j < roomTypeList.length; j++){
                roomType = roomTypeList[j];
                if(roomType.id == roomTypeId) return roomType;
            }            
        }
        let playMode = Constant.mPlayMode == 0 ? 1 : 0;
        roomTypeMap = Constant.mRoomTypesMap[playMode];
        for(let i = 0; i < roomTypeMap.length; i++){
            let roomTypeList = roomTypeMap[i];
            for(let j = 0; j < roomTypeList.length; j++){
                roomType = roomTypeList[j];
                if(roomType.id == roomTypeId) return roomType;
            }            
        }
        
        return null;
    }

    
}