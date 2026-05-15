import { LogUtil } from "../Log/LogUtil";
import proto from '../../Proto/proto.js';
import { NetClient } from "../Network/NetClient";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { SocketConst } from "../Network/SocketConst";
import { User } from "../Models/User";
import { assetManager, director, Prefab, sys } from "cc";
import { ItemManager } from "../Managers/ItemManager";
import { ChatManager } from "../Managers/ChatManager";
import { TipsManager } from "../UI/TipsManager";
import { UIMatchWait } from "../UI/Match/UIMatchWait";
import { LocalStorageUtil } from "../Utils/LocalStorageUtil";
import { RandomUtil } from "../UI/Battle/Utils/RandomUtil";
import { BattleGlobal } from "../UI/Battle/Utils/BattleGlobal";
import { DesyncDetector } from "../UI/Battle/Utils/DesyncDetector";
import { BattleMode } from "../UI/Battle/enums/BattleMode";
import { Util } from "../Utils/Util";
import { NetConfig } from "../Network/NetConfig";
import { NetClientBattle } from "../Network/Battle/NetClientBattle";
import { UIManager } from "../../../Scripts/UI/Common/UIManager";
import { Constant } from "../../../Scripts/Utils/Constant";
import AdManager from "../../../Scripts/Platform/Sdk/AdManager";
import { Loading } from "../UI/Common/Loading";
import { UIRoom } from "../UI/Room/UIRoom";
import { UICharacterSelect } from "../UI/UICharacterDetail/UICharacterSelect";
import { UICharacterSelectInRoom } from "../UI/UICharacterDetail/UICharacterSelectInRoom";
import { LoadResUtil } from "db://assets/Scripts/Utils/LoadResUtil";
import { DataManager } from "../Managers/DataManager";

export class MatchService {
    public static Instance: MatchService = new MatchService();

    private uiMatchWait: any = null;
    private uiCharacter:any = null;
    public Init() {
        EventManager.Instance.addListener(EventType.OnStartMatch, this.OnStartMatch, this)
        EventManager.Instance.addListener(EventType.OnMatchResponse, this.OnMatchResponse, this)
        EventManager.Instance.addListener(EventType.OnCancelMatchResponse, this.OnCancelMatchResponse, this)
        EventManager.Instance.addListener(EventType.OnMyRoom_UI, this.OnMyRoom_UI, this);
        EventManager.Instance.addListener(EventType.OnMyRoom_CloseUI, this.LeaveRoom, this);
        EventManager.Instance.addListener(EventType.OnStartSelectCharacterRes, this.OnStartSelectCharacterRes, this);
        // EventManager.Instance.addListener(EventType.OnSelectCharacterRes, this.OnSelectCharacterRes, this);
    }

    /**
     * 检测是否存在匹配请求
     */
    public CheckExistMatch(): void {
        LogUtil.log("===CheckExistMatch===");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.startMatchReq = new proto.Message.StartMatchRequest();
        message.Request.startMatchReq.checkExistMatch = true;
        NetClient.Instance.SendMessage(message);
    }


    private lastMatchType: number = 0;
    /**
     * 开始匹配请求
     */
    public SendStartMatch(roomTypeId: number, matchType: number): void {
        LogUtil.log("===SendStartMatch===" + roomTypeId);
        UIManager.Instance.show("UILoading");
        BattleGlobal.isExistBattleFlag = false;

        // if (type == -1) {
        //     type = this.lastMatchType;
        // } else {
        //     this.lastMatchType = type;
        // }
        
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.startMatchReq = new proto.Message.StartMatchRequest();
        message.Request.startMatchReq.matchType = matchType;
        message.Request.startMatchReq.checkExistMatch = false;
        message.Request.startMatchReq.roomTypeId = roomTypeId;
        NetClient.Instance.SendMessage(message);
    }


    /** 
     * 开始匹配响应
     */
    private async OnStartMatch(param: any): Promise<void> {        
        let response = param[0] as proto.Message.StartMatchResponse;
        LogUtil.log("===OnStartMatch:{0}", response.result, response.errormsg);
        if (response.result == Constant.Result.Success) {
            // await this.OpenUIMatchWait();            
        } else {
            UIManager.Instance.Close("UILoading");
            
            if(response.result >= 2){
                Constant.existMatch = response.result;
                //console.log("===OnStartMatch When login===" + Constant.existMatch);
                if(response.result == 3)TipsManager.Instance.showTips("AAAA AAA AAAA.");
                EventManager.Instance.dispatch(EventType.OnUserLoginSuccess);                
            }else{
                if(response.errormsg && response.errormsg.length > 0)TipsManager.Instance.showTips(response.errormsg);
            }
        }
    }

    private async OnMyRoom_UI(param: any) {
        let room = param[0] as proto.Message.NRoom;
        console.log("OnMyRoom_UI", param[0]);
        //console.log("===OnMyRoom_UI===", param);
        User.Instance.room = room;
        let ui = await UIManager.Instance.show("UIRoom") as UIRoom;
        if(ui)ui.setRoomInfo();

    }

    public async OnStartSelectCharacterRes(param: any) {
        let remainTime = param[0].remainTime;
        this.uiCharacter = await UIManager.Instance.show("UICharacterSelectInRoom") as UICharacterSelectInRoom;
        if (this.uiCharacter) {
            this.uiCharacter.startCountDown(remainTime);
            this.uiCharacter.SendCharacterDetail(User.Instance.user.character?.cid);
            this.uiCharacter.SetUserCharacterState();
        }
    }

    // public async OnSelectCharacterRes(param: any) {
    //     let response  = param[0];
    //     let selectedCid = response.cid;
    //     console.log("OnSelectCharacterRes : {}", response);
    //     this.uiCharacter.SetUserCharacterState(response);

    //     // let uiCharacter = await UIManager.Instance.show("UICharacterSelect") as UICharacterSelect;
    //     // if (uiCharacter) {
    //     //     uiCharacter.setContext(null);
    //     //     uiCharacter.SendCharacter(selectedCid);
    //     // }
    // }

    /**
     * 打开匹配等待
     */
    public async OpenUIMatchWait(isCancelMatchBtnFlag: boolean = true) {
        this.uiMatchWait = await UIManager.Instance.show("UIMatchWait", false) as UIMatchWait;  //打开匹配弹窗
        if (this.uiMatchWait) {
            this.uiMatchWait.show(isCancelMatchBtnFlag, 0, 30);
        }
    }

    /**
     * 打开匹配等待
     */
    public async OpenUIRoomMatchWait(isCancelMatchBtnFlag: boolean = true) {
        this.uiMatchWait = await UIManager.Instance.show("UIMatchWait", false) as UIMatchWait;  //打开房间匹配弹窗
        if (this.uiMatchWait) {
            this.uiMatchWait.show(isCancelMatchBtnFlag, 0, 30);
        }
    }

    /**
     * 关闭匹配等待
     */
    public CloseUIMatchWait() {
        if (this.uiMatchWait) {   //关闭匹配弹窗 
            this.uiMatchWait.Close();
            this.uiMatchWait = null;
        }
    }

    private timer = null;
    private isCompleteLoad:boolean = false;  //是否完成加载
    /**
     * 匹配响应
     */
    public async OnMatchResponse(param: any) {
        
        let response = param[0] as proto.Message.MatchResponse;Constant.TipsWorkType.KickOutRoom
        LogUtil.log("===OnMatchResponse:{0}", response.result, response.errormsg, response.isClearTheLocalFrameCache);
        this.CloseUIMatchWait();
        TipsManager.Instance.showTips(response.errormsg);

        if (response.result == Constant.Result.Success) {  //AAAA
            if (response.isClearTheLocalFrameCache) {
                console.log('clear the local frame cache1---------------------')
                LocalStorageUtil.RemoveItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id);  //清除上一次的帧操作缓存
                LocalStorageUtil.RemoveItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id);
            }

            BattleGlobal.battleMode = BattleMode.Battle;  //设置为对局模式
                User.Instance.room = response.room;
                // [DESYNC-TEST] A successful MatchResponse means a brand-new
                // match has started for this client. Wipe the cross-tab
                // desync detector state (banner + localStorage log + warned
                // frames) so we never look at stale peerSeed entries from a
                // previous match. Must run BEFORE the new seed is assigned
                // so the next [SEED] / report() calls land in a clean log.
                DesyncDetector.clear();
                RandomUtil.seed = response.room.randomSeed;   //设置战斗随机数种子
                RandomUtil.cumulativeCalls = 0;                // diagnostic counter resets with seed
                RandomUtil.rngTrace = [];                      // [DESYNC-TEST] reset RNG trace per match
                // [SEED-INIT] desync diagnostic — exact seed each tab received from the server
                console.log(`[SEED-INIT] source=MatchResponse roomId=${response.room.id} userId=${User.Instance.user?.id} randomSeed=${response.room.randomSeed}`);
                BattleGlobal.playingMethod = Constant.PlayingMethod.ThreeVsThree;   //设置玩法
                
                if(!Constant.preLoadEnd){
                    // Constant.existMatch = Constant.MatchState.New;
                    // // if(Constant.existMatch == Constant.MatchState.Exist){
                    // EventManager.Instance.dispatch(EventType.OnUserLoginSuccess);
                    // // }else{
                    //     // Util.ToBattleScene();
                    // // }
                    // let enterGameLoadUi = await UIManager.Instance.show('UIEnterGameLoad');
                    // // enterGameLoadUi.start2();
                    // enterGameLoadUi.startFirstResourceLoading();
                }
                


                this.isCompleteLoad = false;  //是否完成加载
                let this_ = this;
    
                // if preload is end, wait for load character resource(only in the battle)
                Constant.loadCharacEnd = false;
                this.timer = setInterval(function () {
                    if (Constant.preLoadEnd && !this_.isCompleteLoad) {
                        clearInterval(this_.timer);
                        this_.isCompleteLoad = true;

                        this_.LoadCharacRes(User.Instance.room);
                        // AdManager.Instance.HideBannerAd();
                        // Util.ToBattleScene(); //跳转到战斗服
                    }
                }, 1000);
            
        }else{
            UIManager.Instance.Close("UILoading");
            //console.log('===AAAAAAA===')
            User.Instance.room = null;
            ChatManager.Instance.ClearRoomChatMsg();
            EventManager.Instance.dispatch(EventType.OnMyRoom_CloseUI);
        }
    }

    public async LoadCharacRes(room : proto.Message.INRoom) {
        let cids = [];
        room.my.forEach((roomUser : proto.Message.INRoomUser) => {
            // cids.push(roomUser?.user?.character?.cid);
            cids.push(roomUser.cCharacterId);
            roomUser.user.character.cid = roomUser.cCharacterId;
        });

        room.enemy.forEach((roomUser : proto.Message.INRoomUser) => {
            // cids.push(roomUser?.user?.character?.cid);
            cids.push(roomUser.cCharacterId);
            roomUser.user.character.cid = roomUser.cCharacterId;
        });

        const loadedAssets: any[] = [];
        for (let i = 0; i < cids.length; i++) {
            const cid = cids[i];
            //"Models/Characters/Yasuo",
            //"LOL_Effects/jayce",
            let resName = DataManager.Instance.characters[cid].Resource;
            if (!LoadResUtil.isContainPrefab(resName)) {
                let modelPath = 'Models/Characters/' + resName + '/Prefab';
                // let effectPath = 'LOL_Effects/' + resName;
                const modelData = await LoadResUtil.loadDirWithPath(Constant.ResBattleBundleList[0], modelPath);
                // const effectData = await LoadResUtil.loadDirWithPath(Constant.ResBattleBundleList[0], effectPath);
                loadedAssets.push(...modelData);
                // loadedAssets.push(...effectData);
                console.log('==============load ' + modelPath + "  finish");
            }
            // console.log('==============load ' + effectPath + "  finish");
        }
        LoadResUtil.setLoadedAssets(loadedAssets);
        Constant.loadCharacEnd = true;
        console.log("===============load characters finish");
        Util.ToBattleScene(); //跳转到战斗服
    }

    
    public async LoadCharacResForTest(room : proto.Message.INRoom) {
        let cids = [];
        room.my.forEach((roomUser : proto.Message.INRoomUser) => {
            // cids.push(roomUser?.user?.character?.cid);
            cids.push(roomUser.cCharacterId);
            roomUser.user.character.cid = roomUser.cCharacterId;
        });

        room.enemy.forEach((roomUser : proto.Message.INRoomUser) => {
            // cids.push(roomUser?.user?.character?.cid);
            cids.push(roomUser.cCharacterId);
            roomUser.user.character.cid = roomUser.cCharacterId;
        });

        const loadedAssets: any[] = [];
        for (let i = 0; i < cids.length; i++) {
            const cid = cids[i];
            //"Models/Characters/Yasuo",
            //"LOL_Effects/jayce",
            let resName = DataManager.Instance.characters[cid].Resource;
            if (!LoadResUtil.isContainPrefab(resName)) {
                let modelPath = 'Models/Characters/' + resName + '/Prefab';
                // let effectPath = 'LOL_Effects/' + resName;
                const modelData = await LoadResUtil.loadDirWithPath(Constant.ResBattleBundleList[0], modelPath);
                // const effectData = await LoadResUtil.loadDirWithPath(Constant.ResBattleBundleList[0], effectPath);
                loadedAssets.push(...modelData);
                // loadedAssets.push(...effectData);
                console.log('==============load ' + modelPath + "  finish");
            }
            // console.log('==============load ' + effectPath + "  finish");
        }
        LoadResUtil.setLoadedAssets(loadedAssets);
        // Constant.loadCharacEnd = true;
        // console.log("===============load characters finish");
        // Util.ToBattleScene(); //跳转到战斗服
    }

    
    public async ReleaseCharacRes(room : proto.Message.INRoom) {
        let cids = [];
        room.my.forEach((roomUser : proto.Message.INRoomUser) => {
            cids.push(roomUser?.user?.character?.cid);
        });

        room.enemy.forEach((roomUser : proto.Message.INRoomUser) => {
            cids.push(roomUser?.user?.character?.cid);
        });

        const names: any[] = [];
        for (let i = 0; i < cids.length; i++) {
            const cid = cids[i];
            //"Models/Characters/Yasuo",
            //"LOL_Effects/jayce",
            let resName = DataManager.Instance.characters[cid].Resource;
            names.push(resName);
            let modelPath = 'Models/Characters/' + resName + '/Prefab';
            assetManager.getBundle('Battle').release(modelPath, Prefab)
        }
        LoadResUtil.releasePrefabs(names);
        console.log("===============release characters finish");
    }

    /**
     * 取消匹配请求
     */
    public SendCancelMatch(): void {
        LogUtil.log("SendCancelMatch");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.cancelMatchReq = new proto.Message.CancelMatchRequest();
        NetClient.Instance.SendMessage(message);
    }

    /** 
     * 取消匹配响应
     */
    private async OnCancelMatchResponse(param: any): Promise<void> {
        let response = param[0] as proto.Message.CancelMatchResponse;
        LogUtil.log("OnCancelMatchResponse:{0}", response.result, response.errormsg);
        this.CloseUIMatchWait();
        TipsManager.Instance.showTips(response.errormsg);
    }

    // Added by kky1106
    async LeaveRoom(){
        //console.log("===LeaveRoom===");
        UIManager.Instance.Close("UILoading");
        UIManager.Instance.Close("UIFollow");
        UIManager.Instance.Close("UIRoom");
        Constant.existMatch == Constant.MatchState.None;
    }
    // ---end

    public SendClickCharacter(cid: any){
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.selectCharacterReq = new proto.Message.SelectCharacterRequest();
        // message.Request.selectCharacter.userId = userId;
        message.Request.selectCharacterReq.cid = cid;
        NetClient.Instance.SendMessage(message);
    }
}