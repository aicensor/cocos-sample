import { LogUtil } from "../Log/LogUtil";

import { NetClient } from "../Network/NetClient";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { SocketConst } from "../Network/SocketConst";
import { User } from "../Models/User";
import { director, native, Sprite, sys } from "cc";
import { TipsManager } from "../UI/TipsManager";
import { RankManager } from "../Managers/RankManager";
import { ChatManager } from "../Managers/ChatManager";
import { DataUtil } from "../Utils/DataUtil";
import { LocalStorageUtil } from "../Utils/LocalStorageUtil";
import { Util } from "../Utils/Util";
import proto from "../../Proto/proto.js";
import securityJS from '../UI/Common/Js/security.js';
import { UIGameOver } from "../UI/Battle/UIGameOver";
import { LookRecordType } from "../UI/Battle/enums/LookRecordType";
import { BattleGlobal } from "../UI/Battle/Utils/BattleGlobal";
import { UIGameRecord } from "../UI/Battle/UIGameRecord";
import { SoundDefine } from "../../../Scripts/Sound/SoundDefine";
import { SoundManager } from "../../../Scripts/Sound/SoundManager";
import { UIManager } from "../../../Scripts/UI/Common/UIManager";
import { Constant } from "../../../Scripts/Utils/Constant";
import { HashMap } from "../../../Scripts/Utils/HashMap";
import { Loading } from "../UI/Common/Loading";
import { Long } from "protobufjs";
import { LoadResUtil } from "../../../Scripts/Utils/LoadResUtil";
import CryptoJS  from "../UI/Common/Js/crypto-js.min.js";
import { EncryptUtil } from "../Utils/EncryptUtil";

export class UserService {
    public static Instance: UserService = new UserService();


    public Init() {
        EventManager.Instance.addListener(EventType.OnUserLogin, this.OnUserLogin, this)
        EventManager.Instance.addListener(EventType.OnUserRegister, this.OnUserRegister, this)
        EventManager.Instance.addListener(EventType.OnUnLock, this.OnUnLock, this)
        EventManager.Instance.addListener(EventType.OnCharacterDetail, this.OnCharacterDetail, this)
        
        EventManager.Instance.addListener(EventType.OnAttrPromoteInfo, this.OnAttrPromoteInfo, this)
        EventManager.Instance.addListener(EventType.OnGetRankInfo, this.OnGetRankInfo, this)
        EventManager.Instance.addListener(EventType.OnFollowRes, this.OnFollowRes, this)
        EventManager.Instance.addListener(EventType.OnUserStatusChange, this.OnUserStatusChange, this)
        EventManager.Instance.addListener(EventType.OnHeartBeat, this.OnHeartBeat, this)
        EventManager.Instance.addListener(EventType.OnUserStatusQuery, this.OnUserStatusQuery, this)
        EventManager.Instance.addListener(EventType.OnUpdateNickName, this.OnUpdateNickName, this)

        EventManager.Instance.addListener(EventType.OnQueryHistoryRecordDetail, this.OnQueryHistoryRecordDetail, this)
        EventManager.Instance.addListener(EventType.OnTiLiResuCoinGet, this.OnTiLiResuCoinGet, this)
        EventManager.Instance.addListener(EventType.OnDataOperateRes, this.OnDataOperateRes, this)
        EventManager.Instance.addListener(EventType.OnGetTaskInfoRes, this.OnGetTaskInfo, this)
        EventManager.Instance.addListener(EventType.OnGetPossibleUserNameRes, this.OnGetPossibleUserNameRes, this)      
        

        // Added by kky1106        
        EventManager.Instance.addListener(EventType.OnSuggestionAnswer, this.OnSuggestionAnswer, this);
        EventManager.Instance.addListener(EventType.OnAvatarInfoRes, this.OnAvatarInfoResponse, this);
        EventManager.Instance.addListener(EventType.OnNickInfoRes, this.OnNickInfoResponse, this);
        EventManager.Instance.addListener(EventType.OnBuyAvatarRes, this.OnBuyAvatarResponse, this);
        EventManager.Instance.addListener(EventType.OnBuyNickRes, this.OnBuyNickResponse, this);

        EventManager.Instance.addListener(EventType.OnFollowReqRes, this.OnFollowReqRes, this);
        
        // ---end
    }


    public ConnectToServer(): void {
        // LogUtil.log("ConnectToServer() Start ");
        NetClient.Instance.Connect();
    }


    /**
     * 请求登录
     * @param user 
     * @param psw 
     */
    public SendLogin( cid: string, user: string, psw: string, gender: number ): void {
        LogUtil.log("===UserLoginRequest===" + user + " psw:" + psw);
        UIManager.Instance.show("UILoading");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.userLogin = new proto.Message.UserLoginRequest();
        message.Request.userLogin.userName = user;
        message.Request.userLogin.cid = cid;
        message.Request.userLogin.gender = gender;
        message.Request.userLogin.password = EncryptUtil.sha256Hex(psw);

        if (!NetClient.Instance.connected) {
            this.ConnectToServer();
        }
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 请求登录根据uuid
     * @param uuid 第三方账号id 如微信登录时传code值(微信服务端帮获取openid), qq等其他第三方,客户端直接获取好账号唯一id和昵称和头像
     * @param nickname 昵称
     * @param avatar 头像地址
     * @param loginType 登录类型 type:0 wechat, type:1 qq  2 抖音 3 360web 等...有了再加 
     */
    public SendLoginByOpenId(uuid: string, nickname?: string, avatar?: string, loginType?: number): void {
        LogUtil.log("UserLoginByThirdRequest:uuid :" + uuid + ",name:" + nickname + ",loginType:" + loginType);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.userLoginByThirdReq = new proto.Message.UserLoginByThirdRequest();
        message.Request.userLoginByThirdReq.uuid = uuid;
        message.Request.userLoginByThirdReq.name = nickname;
        message.Request.userLoginByThirdReq.avatar = avatar;
        message.Request.userLoginByThirdReq.loginType = loginType;

        if (!NetClient.Instance.connected) {
            this.ConnectToServer();
        }
        NetClient.Instance.SendMessage(message);
    }



    /**
     * 登录响应
     * @param param 
     */
    public OnUserLogin(param: any): void {
        UIManager.Instance.Close("UILoading");
        let response = param[0];
        // Object.keys(response).forEach(key => {
        //     const value = response[key];
        //     console.log(`  ${key}:`, typeof value, value);
            
        //     // If it's an object/array, log its contents too
        //     if (typeof value === 'object' && value !== null) {
        //         if (Array.isArray(value)) {
        //             console.log(`    Array[${value.length}] contents:`);
        //             console.log(value);
        //         } else {
        //             console.log('    Object contents:');
        //             console.table(value);
        //         }
        //     }
        // });
        
        // console.log("===vincent: OnLogin: errormsg", response.errormsg + "response.result: " + response.result );
        if (response.result == Constant.Result.Success) {
            EventManager.Instance.dispatch(EventType.OnUIMainLoadShow, true);
            
            try {
                // 程序中的某些操作
                User.Instance.Init();
                User.Instance.user = response.user;
                
                // //console.log("===kky user===" + JSON.stringify(response));

                // DataUtil.rsaKey = securityJS.RSAUtils.getKeyPair(response.exponent, '', response.modulus);
                // //console.log('rsaKey=' + response.rsaKey)
                Constant.token = response.token;
                // //console.log('设置领取奖励次数', response.rewardFreeCoinList)
                User.Instance.rewardFreeCoinList = response.rewardFreeCoinList;   //设置领取奖励次数
                User.Instance.signInDays = response.signInDays;   //已经签到的天数
                User.Instance.drawIndexList = response.drawIndexList;   //抽奖下标数组
                // //console.log('已经签到的天数', response.signInDays, User.Instance.drawIndexList)
                User.Instance.showBannerAD = response.showBannerAd == 1;
                    
                // Added by kky1106
                User.Instance.mLoginUsers = response.tcnt;
                User.Instance.loginDays = response.loginDays;
                User.Instance.ownAvatarStr = response.ownAvatarStr;
                User.Instance.ownNicknameStr = response.ownNicknameStr;
                User.Instance.mUsername = response.username;

                //Initialize the finished tasks count when the user logins.
                User.Instance.allReceived = response.allReceived;

                var sysData = LocalStorageUtil.GetItem(LocalStorageUtil.KEY_SYS);
                var sysDataList = [];
                if(sysData != null)sysDataList = JSON.parse(sysData);
                for(let i = 0; i < sysDataList.length; i++){
                    switch(sysDataList[i].id){
                        case "maxLoginDays":
                            User.Instance.mMaxLoginDays = parseInt(sysDataList[i].configValue);
                            break;
                        case "firstLoginDayReward":
                            User.Instance.mFirstLoginDayReward = parseInt(sysDataList[i].configValue);
                            break;
                        case "loginRewardIncrement":
                            User.Instance.mLoginRewardIncrement = parseInt(sysDataList[i].configValue);
                            break;

                    }
                }
                // ---end

                Constant.isOnline = response.onlineMode == 1;
                
                // //console.log('isOnline, newGuild, loginDays:', response.onlineMode == 1, response.user.newGuild == 0, response.loginDays)
                //缓存活跃前10名
                User.Instance.rankList = [];

                // added by vincent at 24/10/2025
                //console.log("===userLoginResponse=====", response);
                User.Instance.alreadyGetTodayReward = response.alreadyGetTodayReward;                
                User.Instance.birthDayReward = response.birthDayReward;
                User.Instance.holidayReward = response.holidayReward;

                //Added by iro
                User.Instance.mTimeDifference = response.serverTime - sys.now();

                for (let i = 0; i < response.ranks.length; i++) {
                    let rankvo = response.ranks[i];
                    User.Instance.rankList.push(rankvo);
                }

                //用户数据初始完, 刷新主界面
                Util.IsLogin = true;


                //效验是否和上次登录用户一致
                let lastLoginUserId = LocalStorageUtil.GetItem(LocalStorageUtil.userId);
                if (lastLoginUserId && parseInt(lastLoginUserId) != User.Instance.user.id) {  //不一致
                    //console.log('和上次用户登录不一致');
                    LocalStorageUtil.RemoveItem(LocalStorageUtil.privateMessagesKey + lastLoginUserId);
                    LocalStorageUtil.RemoveItem(LocalStorageUtil.allFrameHandlesKey + lastLoginUserId);
                    LocalStorageUtil.RemoveItem(LocalStorageUtil.stateRecordKey + lastLoginUserId);
                }
                LocalStorageUtil.SetItem(LocalStorageUtil.userId, User.Instance.user.id + '');
                EventManager.Instance.dispatch(EventType.OnRefreshUserLogins_UI);


                // ChatManager.Instance.InitPrivateUserList();
            } catch (e) {
                // 输出其他错误信息
                //console.log(e.message);
                //console.log(e.stack);
            }


        }
        else{
            console.log("===vincent: OnLogin: errormsg", response.errormsg);
            MessageBox.Show(response.errormsg, "AAAA", MessageBoxType.Error);
        }
    }

    /**
     * 请求注册
     * @param user 
     * @param psw 
     */
    public SendRegister(cid: string, userName: string, userId: string, userBirthday: string, gender: boolean, psw: string): void {
        UIManager.Instance.show("UILoading");
        console.log("UserRegisterRequest:user :" + cid + userName + userId + userBirthday + gender + " psw:" + psw);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.userRegister = new proto.Message.UserRegisterRequest();
        message.Request.userRegister.loginCid = cid
        message.Request.userRegister.realName = userName
        message.Request.userRegister.birth = userBirthday
        message.Request.userRegister.citizenId = '';
        message.Request.userRegister.userName = userId
        message.Request.userRegister.password = EncryptUtil.sha256Hex(psw);
        message.Request.userRegister.type = 0;
        if(gender) {
            message.Request.userRegister.gender = 1;
        } else {
            message.Request.userRegister.gender = 0;
        }
        // if (Constant.qihu360Web) {
        //     message.Request.userRegister.type = 1;
        // }

        if (!NetClient.Instance.connected) {
            this.ConnectToServer();
        }
        NetClient.Instance.SendMessage(message);

    }

    /**
     * 注册响应
     * @param param 
     */
    public OnUserRegister(param: any): void {
        console.log("===vincent: OnUserRegister: {param}===", param);
        UIManager.Instance.Close("UILoading");
        let response = param[0];
        console.log("OnUserRegister:{0} [{1}]", response.result, response.errormsg);
        if (response.result == Constant.Result.Success) {
            //登录成功，进入角色选择
            //console.log('注册成功')
            MessageBox.Show(response.errormsg, "AAAAAA", MessageBoxType.Information);
            EventManager.Instance.dispatch(EventType.OnRegisterUIDiable, response);
        }
        else
            console.log("===vincent: OnUserRegister: errormsg", response.errormsg);
            MessageBox.Show(response.errormsg, "AA", MessageBoxType.Error);
    }

    /**
     * 请求解锁
     */
    public SendUnLock(cCharacterId: number): void {

        UIManager.Instance.show("UILoading");
        console.log("UnLockRequest::cCharacterId :" + cCharacterId);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.unLockReq = new proto.Message.UnLockRequest();
        message.Request.unLockReq.cCharacterId = cCharacterId;
        NetClient.Instance.SendMessage(message);
    }
    /**
     * 解锁响应
     */
    public OnUnLock(param: any): void {

        UIManager.Instance.Close("UILoading");
        let response = param[0];
        // LogUtil.log("OnUnLock:{0} [{1}]", response.unLockCharacter, response.errormsg);
        console.log("OnUnLock:{0} [{1}]", response.unLockCharacter, response.errormsg);
        if (response.result == Constant.Result.Success) {
            // MessageBox.Show(response.errormsg, "提示", MessageBoxType.Information);
            TipsManager.Instance.showTips('AAAAA AAAAAAA.');
            //更新客户端解锁角色
            if (response.unLockCharacter) {
                if(User.Instance.user.unLockCharacters){
                    let exists = false;
                    for(let i = 0; i < User.Instance.user.unLockCharacters.length; i++){
                        if(User.Instance.user.unLockCharacters[i].cid == response.unLockCharacter.cid){
                            exists = true;
                            break;
                        }
                        
                    }

                    if(!exists){
                        User.Instance.user.unLockCharacters.push(response.unLockCharacter);
                    }
                    
                }else{
                    User.Instance.user.unLockCharacters = [];
                    User.Instance.user.unLockCharacters.push(response.unLockCharacter);
                }

                let arr = [];
                let k = 0;
                for(let i = 0; i < User.Instance.user.trialCharacters.length; i++){
                    if(User.Instance.user.trialCharacters[i].cid != response.unLockCharacter.cid){
                        //console.log("===trial pop===" + k);
                        arr[k++] = User.Instance.user.trialCharacters[i];                            
                    }else{
                        //console.log("===trial pop exist===" + i);
                    }
                }
                User.Instance.user.trialCharacters = arr;

                EventManager.Instance.dispatch(EventType.UICharacterSelect_list); //刷新列表
                UIManager.Instance.Close("UICharacter");
            }
        } else {
            MessageBox.Show(response.errormsg, "AA", MessageBoxType.Error);
        }
    }

    /**
     * 请求英雄详情
     */
    public SendCharacterDetail(userId: number|Long, tCharacterId: number): void {
            LogUtil.log("===CharacterDetailRequest::userId：" + userId + "，tCharacterId :" + tCharacterId);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.characterDetail = new proto.Message.CharacterDetailRequest();
        message.Request.characterDetail.userId = userId;
        message.Request.characterDetail.tCharacterId = tCharacterId;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 英雄详响应
     */
    public OnCharacterDetail(param: any): void {
        let response = param[0];
        LogUtil.log("===OnCharacterDetail:{0} [{1}]", response);
        EventManager.Instance.dispatch(EventType.OnCharacterDetail_UI, response);
    }

    /**
    * 请求切换英雄
    */
    public SendSwitchCharacter(tCharacterId: number): void {
        // if (User.Instance.user.character?.tid == tCharacterId) {
        //     MessageBox.Show("AAA AA AAAAAAA.", "AA", MessageBoxType.Information);
        //     return;
        // }
        // LogUtil.log("SwitchCharacterRequest::tCharacterId :" + tCharacterId);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.switchCharacterReq = new proto.Message.SwitchCharacterRequest();
        message.Request.switchCharacterReq.tCharacterId = tCharacterId;
        NetClient.Instance.SendMessage(message);
    }

    

    /**
    * 请求提升属性
    */
    public SendAttrPromote(itemId: number, attrPromoteType: any, useMofu: boolean, character?: any): void {
        LogUtil.log("AttrPromoteRequest:itemId :" + itemId + "，attrPromoteType=" + attrPromoteType);
        //console.log("======================SendAttrPromote.Character==================", character);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.attrPromote = new proto.Message.AttrPromoteRequest();
        message.Request.attrPromote.itemId = itemId;
        message.Request.attrPromote.characterId = character?.cid;
        // message.Request.attrPromote.useMofu = useMofu;
        message.Request.attrPromote.attrPromoteType = attrPromoteType;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 提升属性响应
     */
    public OnAttrPromoteInfo(param: any): void {
        let response = param[0];
        LogUtil.log("OnAttrPromoteInfo:{0} [{1}]", response.result, response.errormsg);
        UIManager.Instance.Close("UILoading");
        if (response.result == Constant.Result.Success) {   //AA
            LogUtil.log("AA");
            // TipsManager.Instance.showTips(response.errormsg);
            // MessageBox.Show(response.errormsg, "强化结果");
            EventManager.Instance.dispatch(EventType.OnAttrPromoteInfo_UI, response);
            // SoundManager.Instance.PlaySound(SoundDefine.SFX_Success);
        } else {
            // TipsManager.Instance.showTips(response.errormsg);
            EventManager.Instance.dispatch(EventType.OnAttrPromoteInfo_UI, response);
            // MessageBox.Show(response.errormsg, "强化结果");
        }
    }

    /**
     * 请求获取排行
     */
    public SendGetRankInfo(num: number, playMode: number = 0): void {
        let message = new proto.Message.NetMessage()
        message.Request = {
            rankInfoReq: {
                rankType: num, 
                playModeType: playMode
            }
        };
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 获取排行响应
     */
    public OnGetRankInfo(param: any): void {
        let response = param[0];
        // LogUtil.log("GetRankInfo排行响应", response);
        RankManager.Instance.OnGetRankInfoRes(param);
    }

    /**
     * 请求关注/取消关注
     */
    public SendFollow(userId: number, isFollow: boolean): void {
        LogUtil.log("FollowRequest");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.followReq = new proto.Message.FollowRequest();
        message.Request.followReq.userId = userId;
        message.Request.followReq.isFollow = isFollow;
        NetClient.Instance.SendMessage(message);
    }

    //
    public SendFollowAccept(selfId: number, fromUserId: number, isFollow: boolean): void {
        LogUtil.log("FollowRequest");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.followAcceptReq = new proto.Message.FollowRequest();
        message.Request.followAcceptReq.userId = selfId;
        message.Request.followAcceptReq.fromUserId = fromUserId;
        message.Request.followAcceptReq.isFollow = isFollow;
        NetClient.Instance.SendMessage(message);
    }



    /**
     * 关注/取消关注响应
     */
    public OnFollowRes(param: any): void {
        let response = param[0];
        LogUtil.log("FollowResponse", response);
        if (response.result == Constant.Result.Success) {   //成功
            LogUtil.log("成功");
            TipsManager.Instance.showTips(response.errormsg);
            EventManager.Instance.dispatch(EventType.OnFollowListRes_UI, response);
            // if( response.isAdd ) {
            //     TipsManager.Instance.showTips(response.errormsg);
            // } else {
            //     EventManager.Instance.dispatch(EventType.OnFollowRes_UI, response);
            // }
            
            // Change the target user's state as waiting.
            // EventManager.Instance.dispatch(EventType.OnFollowRes_UI, response);
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
    }


    public OnFollowReqRes(param: any): void {
        let response = param[0];
        LogUtil.log("===vincent: OnFollowReqRes: {param}===", param);
        EventManager.Instance.dispatch(EventType.OnFollowReqRes_UI, response);
    }



    /**
     * 用户状态变更响应
     */
    public OnUserStatusChange(param: any): void {
        let response = param[0];
        LogUtil.log("UserStatusChangeResponse");
        EventManager.Instance.dispatch(EventType.OnUserStatusChange_UI, response);
    }

    /**
     * 请求心跳
     */
    public SendHeartBeat(): void {
        //console.log('HeartBeatRequest')
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.heartBeatReq = new proto.Message.HeartBeatRequest();
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 心跳响应
     */
    public OnHeartBeat(param: any) {
        let response = param[0];
        //console.log('===HeartBeatResponse===', response)
        EventManager.Instance.dispatch(EventType.OnHeartBeat_UI, response);
    }

    /**
     * 请求用户在线、离线状态查询 
     */
    public SendUserStatusQuery(userIds: Array<number>): void {
        LogUtil.log("SendUserStatusQuery");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.userStatusQueryReq = new proto.Message.UserStatusQueryRequest();
        message.Request.userStatusQueryReq.userIds = userIds;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 用户在线、离线状态响应
     */
    public OnUserStatusQuery(param: any) {
        let response = param[0];
        LogUtil.log("OnUserStatusQuery");
        EventManager.Instance.dispatch(EventType.OnUserStatusQuery_UI, response.status);
    }

    private nicknameTemp: string = '';
    private avatarTemp: string = '';
    /**
     * 请求修改昵称
     */
    public SendUpdateNickName(nickname: string, avatar: string): void {
        LogUtil.log("SendUpdateNickName", nickname, avatar);
        this.nicknameTemp = nickname;
        this.avatarTemp = avatar;
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.updateNickName = new proto.Message.UpdateNickNameRequest();
        message.Request.updateNickName.nickname = nickname;
        message.Request.updateNickName.avatar = avatar;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 修改昵称响应
     */
    public OnUpdateNickName(param: any) {
        let response = param[0];
        LogUtil.log("OnUpdateNickName");
        if (response.result == Constant.Result.Success) {   //成功
            User.Instance.user.nickname = this.nicknameTemp;
            if (this.avatarTemp) {
                User.Instance.user.avatar = this.avatarTemp;
            }
            // EventManager.Instance.dispatch(EventType.OnChatMsg_UI);
            EventManager.Instance.dispatch(EventType.OnUpdateNicknameSuccess_UI);
            TipsManager.Instance.showTips('修改昵称成功');
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
    }

    /**
     * 请求查询历史战绩
     */
    public SendQueryHistoryRecordList(userId: number, pageNum: number = 1): void {
        console.log("SendQueryHistoryRecordList", userId);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.queryHistoryRecordListReq = new proto.Message.QueryHistoryRecordListRequest();
        message.Request.queryHistoryRecordListReq.userId = userId;
        message.Request.queryHistoryRecordListReq.pageNum = pageNum;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 请求查询历史战绩详情
     * @param 历史战绩id
     */
    public SendQueryHistoryRecordDetailRequest(id: number, userId: number): void {
        LogUtil.log("SendQueryHistoryRecordDetailRequest");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.queryHistoryRecordDetailReq = new proto.Message.QueryHistoryRecordDetailRequest();
        message.Request.queryHistoryRecordDetailReq.id = id;
        message.Request.queryHistoryRecordDetailReq.userId = userId;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 响应查询历史战绩详情
     */
    public async OnQueryHistoryRecordDetail(param: any) {
        //console.log('OnQueryHistoryRecordDetail')
        let response = param[0];
        let arr = JSON.parse(response.data);
        let map = new HashMap();
        map.data = JSON.parse(arr[1]).map || {}
        BattleGlobal.battleRecordData = [JSON.parse(arr[0]), map];
        // //console.log('battleRecordData', BattleGlobal.battleRecordData)
        //打开历史战绩
        let uIGameRecord = await UIManager.Instance.show("UIGameRecord") as UIGameRecord;
        if (uIGameRecord) {
            uIGameRecord.openHandle(LookRecordType.HistoryRecord, response.userId);
        }
    }

    /**
     * 体力、复活币获取请求
     * @param type 1、体力  2、复活币
     */
    public SendTiLiResuCoinGet(type: number): void {
        LogUtil.log("SendTiLiResuCoinGet");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.tiLiResuCoinGetReq = new proto.Message.TiLiResuCoinGetRequest();
        message.Request.tiLiResuCoinGetReq.type = type;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 体力、复活币获取响应
     */
    public OnTiLiResuCoinGet(param: any) {
        let response = param[0];
        LogUtil.log("OnTiLiResuCoinGet");
        if (response.result == Constant.Result.Success) {   //成功
            TipsManager.Instance.showTips(response.errormsg);
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
    }


    /**
     * 数据操作请求
     * @param type 1、双倍获取战斗奖励
     */
    public SendDataOperate(type: number): void {
        LogUtil.log("SendTiLiResuCoinGet");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.dataOperateReq = new proto.Message.DataOperateRequest();
        message.Request.dataOperateReq.type = type;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 数据操作响应
     */
    public OnDataOperateRes(param: any) {
        let response = param[0];
        LogUtil.log("OnDataOperateRes");
        if (response.result != Constant.Result.Success) {   //失败
            TipsManager.Instance.showTips(response.errormsg);
        }
    }


    /**
     * 领取每日任务宝箱
     */
    public SendRewardTaskBox(boxId: number, taskId: number, ): void {
        //console.log("dailyTaskRewardReq:{0}{1}", boxId, taskId);
        let message = new proto.Message.NetMessage()
        message.Request = {
            dailyTaskRewardReq: {
                boxId: boxId,
                taskId: taskId
            }
        };
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 分享
     */
    public SendShareTask(type: number): void {
        let message = new proto.Message.NetMessage()
        message.Request = {
            shareGameReq: {
                type: type
            }
        };
        NetClient.Instance.SendMessage(message);
    }


    /**
     * 请求每日任务信息
     */
    public SendGetTaskInfo(): void {
        let message = new proto.Message.NetMessage()
        message.Request = {
            getTaskInfoReq: {

            }
        };
        NetClient.Instance.SendMessage(message);
    }

    

    // private loginFirst:boolean = false;
    /**
     * 获取任务响应
     */
    public OnGetTaskInfo(param: any): void {
        let response = param[0];
        User.Instance.taskInfo = response;
        LogUtil.log("GetTaskInfo响应", User.Instance.taskInfo);
        EventManager.Instance.dispatch(EventType.OnTaskInfoRefreshUI);
        // if (response.isRedPoint || !this.loginFirst) {
        //     EventManager.Instance.dispatch(EventType.OnChangeTaskRedNum, response.isRedPoint);
        // }
        // this.loginFirst = true;
    }

    public getPossibleUserNameRequest(cid: string,   type: number, realName?: string, birth?: string):void {
        LogUtil.log("getPossibleUserNameRequest:cid :" + cid + " username:" + realName);
        UIManager.Instance.show("UILoading");
        
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.getPossibleUserNameReq = new proto.Message.GetPossibleUserNameRequest();
        message.Request.getPossibleUserNameReq.cid = cid;
        message.Request.getPossibleUserNameReq.type = type;

        if(realName) {
            message.Request.getPossibleUserNameReq.realname = realName;
        }
        
        if(birth) {
            message.Request.getPossibleUserNameReq.birth = birth;
        }
        
        if (!NetClient.Instance.connected) {
            this.ConnectToServer();
        }
        NetClient.Instance.SendMessage(message);
    }

    public OnGetPossibleUserNameRes(param: any) {
        UIManager.Instance.Close("UILoading");
        let response = param[0];
        LogUtil.log("OnGetPossibleUserNameRes:", param[0]);

        if(response.result == Constant.Result.Success) {
            EventManager.Instance.dispatch(EventType.OnUserNameListInit, response);
        } else {
            MessageBox.Show('AAAAA AAA AAAAAAA.');
        }
    }	

	// added by vincent at 24/10/2025
    public SendReceivedRewardRequest() {
        UIManager.Instance.show("UILoading");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.rewardCoinReq = new proto.Message.RewardCoinRequest();
        message.Request.rewardCoinReq.type = 0;
        if (!NetClient.Instance.connected) {
            this.ConnectToServer();
        }
        LogUtil.log("SendReceivedRewardRequest", message);
        NetClient.Instance.SendMessage(message);
    }

    // Added by kky1106 AAAAAA
    public SendSuggestion(comment: string) {
        UIManager.Instance.show("UILoading");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.commentReq = new proto.Message.CommentRequest();
        message.Request.commentReq.comment = comment;

        if (!NetClient.Instance.connected) {
            this.ConnectToServer();
        }
        LogUtil.log("SendReceivedRewardRequest", message);
        NetClient.Instance.SendMessage(message);
    }

    public OnSuggestionAnswer(param: any) {
        UIManager.Instance.Close("UILoading");

        let response = param[0];
        LogUtil.log("===OnSuggestionAnswer:", response);

        TipsManager.Instance.showTips(response.errormsg);
        if(response.result == Constant.Result.Success) {
            EventManager.Instance.dispatch(EventType.OnSendSuggestionSuccess, response);
        }
    }

    public SendAvatarInfoRequest(updateTime: number): void {
        LogUtil.log("===SendAvatarInfoRequest===" + updateTime);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.avatarInfoReq = new proto.Message.AvatarInfoRequest();
        message.Request.avatarInfoReq.updateTime = updateTime;
        NetClient.Instance.SendMessage(message);
    }

    public OnAvatarInfoResponse(param: any) {
        console.log("===OnAvatarInfoResponse===", param);
        EventManager.Instance.dispatch("OnAvatarListRefreshUI", param)
    } 

    public SendNickInfoRequest(updateTime: number): void {
        LogUtil.log("===SendNickInfoRequest===" + updateTime);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.nicknameInfoReq = new proto.Message.NicknameInfoRequest;
        message.Request.nicknameInfoReq.updateTime = updateTime;
        NetClient.Instance.SendMessage(message);
    }

    public OnNickInfoResponse(param: any) {
        //console.log("===OnNickInfoResponse===", param);
        EventManager.Instance.dispatch("OnNickListRefreshUI", param);
    }

    public SendBuyAvatarRequest(avatarId: number): void {
        LogUtil.log("===SenBuyAvatarRequest===" + avatarId);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.buyAvatarReq = new proto.Message.BuyAvatarRequest;
        message.Request.buyAvatarReq.avatarId = avatarId;
        NetClient.Instance.SendMessage(message);
    }

    public OnBuyAvatarResponse(param: any) {
        //console.log("===OnBuyAvatarResponse===", param);
        EventManager.Instance.dispatch("OnBuyAvatarRefreshUI", param);
    }

    public SendBuyNickRequest(nickId: number): void {
        LogUtil.log("===SendBuyNickRequest===" + nickId);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.buyNicknameReq = new proto.Message.BuyNicknameRequest;
        message.Request.buyNicknameReq.nicknameId = nickId;
        NetClient.Instance.SendMessage(message);
    }

    public SendSwitchAvatarAndNickRequest(avatar: any, nickname: any): void {
        LogUtil.log("===SendSwitchAvatarAndNickRequest===" + avatar + " : " + nickname);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.switchNicknameAvatarReq = new proto.Message.SwitchNicknameAvatarRequest;
        if(avatar != null)message.Request.switchNicknameAvatarReq.avatarName = avatar;
        if(nickname != null)message.Request.switchNicknameAvatarReq.nickname = nickname;
        NetClient.Instance.SendMessage(message);
    }

    public OnBuyNickResponse(param: any) {
        //console.log("===OnBuyNickResponse===", param);
        EventManager.Instance.dispatch("OnBuyNickRefreshUI", param);
    }

    public SendCharacterAttrRequest(cid: number): void {
        LogUtil.log("===CharacterAttrRequest::tCharacterId :" + cid);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.characterAttrReq = new proto.Message.CharacterAttrRequest();
        message.Request.characterAttrReq.cId = cid;
        NetClient.Instance.SendMessage(message);
    }
	// ----end

	
    // Added by kky1106
    public drawAvatar(avatarName: string, spriteNode: Sprite){
        if(avatarName == "avatar_male" || avatarName == "avatar_female"){
            spriteNode.spriteFrame = LoadResUtil.getPictures(avatarName);
        }else{
            this.downloadImage("avatar", avatarName, spriteNode);
        }
    }

    public downloadImage(endPoint: string, fileName: string, spriteNode: Sprite){
        var url = Constant.httpUrl + "AdminController/" + endPoint + "/?name=" + fileName;
        if(sys.platform == Constant.ANDROID){       
          var destPath = native.fileUtils.getWritablePath() + endPoint + "/" + fileName;  
          if(!native.fileUtils.isFileExist(destPath)){
                //console.log("===android download avatar start===" + destPath);             
                
                var downloader = new native.Downloader();      
                downloader.createDownloadTask(url, destPath);
                downloader.onSuccess = (task) => {
                  //console.log('===android download avatar Success!===');          // call when task download success 
                  LoadResUtil.getAndSetRemoteImage(destPath, spriteNode);
                };


                // this calls the native static method to download the file from the server. And success callback function draws the UI.
                // native.reflection.callStaticMethod("com/cocos/game/AppActivity", "download", "(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V", "download_test", url, destPath, fileName);
          }else{
             //console.log("===android user downloaded avatar===") 
              LoadResUtil.getAndSetRemoteImage(destPath, spriteNode);
          }
        
        }else{
            LoadResUtil.getAndSetRemoteImage(url, spriteNode);
        }
    }

    public getMatchViewerList(playModeType: number) {
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.liveRoomInfoReq = new proto.Message.LiveRoomInfoRequest();
        message.Request.liveRoomInfoReq.playModeType = 1;
        NetClient.Instance.SendMessage(message);
    }

    public SendBuyDiamondRequest(tabIndex: number, data: any) {
        console.log("SendBuyDiamondRequest: {0}", tabIndex);
        console.log("SendBuyDiamondRequest: {1}", data.itemId);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.buyDiamondReq = new proto.Message.BuyDiamondRequest();
        message.Request.buyDiamondReq.tabId = data.tabId;
        message.Request.buyDiamondReq.itemId = data.itemId;
        message.Request.buyDiamondReq.amount = data.amount;
        NetClient.Instance.SendMessage(message);
    }

    public SendBuyCoinRequest(tabIndex: number, data: any) {
        console.log("SendBuyCoinRequest: {0}", tabIndex);
        console.log("SendBuyCoinRequest: {1}", data.itemId);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.buyCoinReq = new proto.Message.BuyCoinRequest();
        message.Request.buyCoinReq.tabId = data.tabId;
        message.Request.buyCoinReq.itemId = data.itemId;
        NetClient.Instance.SendMessage(message);
    }

    public OnMatchViewRequest(roomId: number) {
        if(roomId) {
            let message = new proto.Message.NetMessage();
            message.Request = new proto.Message.NetMessageRequest();
            message.Request.addLiveReq = new proto.Message.AddLiveRequest();
            message.Request.addLiveReq.roomId = roomId;
            NetClient.Instance.SendMessage(message);
        }
    }

    public OnMatchViewResponse(param: any) {
        console.log("OnMatchViewResponse", param);
    }





    
    //AAAAAA
    public numformat (num: Number|Long) {
        var strNum = num.toString();
        var tmpNum = "";
        if (strNum.length > 3) {
            let insertIndex = strNum.length-3;
            while(insertIndex >= 0){
                tmpNum =  " " + strNum.substr(insertIndex)  + tmpNum;
                strNum = strNum.substr(0, insertIndex);
                insertIndex = strNum.length-3;
                if(insertIndex < 0)tmpNum = strNum + tmpNum;
            }
            var len = strNum.length;
            // var rm = len%3;
            // var step = len/3;
            // tmpNum = strNum.slice(0, rm);
            // for(var i = 0; i < step; i++){
            //     // //console.log("===tmpNum===" + tmpNum);
            //     tmpNum += " " + strNum.slice(rm + i*3, rm + i*3 + 3);    
            // }
        } else{
            tmpNum = strNum;
        }
        return tmpNum;
    }

    public getDateFromTimestamp (timestamp: number, singleline: boolean, type: number) {
        // TimeStamp To Date String
        let reviseTimeStamp = this.reviseTimezone(timestamp);
        let genDate = new Date(reviseTimeStamp);
        let date1 = new Date(0);
        let date2 = new Date(1765554316115);
        if (type == 0) {
            return genDate.getFullYear() + "." + (genDate.getMonth() + 1) + "." + genDate.getDate() + "." + (singleline ? " " : "\n") + this.azs(genDate.getHours()) + ":" + this.azs(genDate.getMinutes()) + ":" + this.azs(genDate.getSeconds()) + " ";
        }
        return this.azs(genDate.getHours()) + ":" + this.azs(genDate.getMinutes()) + ":" + this.azs(genDate.getSeconds());
    }
    public getDateFromTimestamp2 (timestamp: number, singleline: boolean, type: number) {
        // TimeStamp To Date String
        var genDate = new Date(this.reviseTimezone(timestamp));
        return genDate.getFullYear() + "." + (genDate.getMonth() + 1) + "." + genDate.getDate();
    }

    public reviseTimezone (timestamp: number) {
        // Local Time To Server Time (Asia/Pyongyang)
        var localTime = new Date();
        var tzOfs = (localTime.getTimezoneOffset() + 540) * 60000;
        return Number(timestamp) + tzOfs;
    }   

    public azs(num) {
        // Add Zero 
        if (num < 10) {
            num = "0" + num;
        }
        return num;
    }
    // ---end    

    OnCntRequest() {
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.cntReq = new proto.Message.CntRequest;
        message.Request.cntReq.playModeType = Constant.mPlayMode + 1;
        message.Request.cntReq.subModeType = Constant.mSubMode + 1;
        
        NetClient.Instance.SendMessage(message);
  }

    GetUserStatusProgress() {
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.getUserProgressStatusReq = new proto.Message.GetUserProgressStatusRequest;
        NetClient.Instance.SendMessage(message);
    }


}