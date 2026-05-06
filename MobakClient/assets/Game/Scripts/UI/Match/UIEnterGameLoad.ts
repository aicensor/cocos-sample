
import { _decorator, Component, Node, Sprite, Label, director, Scene, SceneAsset, sys } from 'cc';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import proto from '../../../Proto/proto.js';
import { BattleService } from '../../Services/BattleService';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { LogUtil } from '../../Log/LogUtil';
import { NetConfig } from '../../Network/NetConfig';
import { NetClientBattle } from '../../Network/Battle/NetClientBattle';
import { BattleGlobal } from '../Battle/Utils/BattleGlobal';
import { BattleMode } from '../Battle/enums/BattleMode';
import { Util } from '../../Utils/Util';
import { MatchService } from '../../Services/MatchService';
import { NetClient } from '../../Network/NetClient';
import { RandomUtil } from '../Battle/Utils/RandomUtil';
import { BattleData } from '../Battle/Utils/BattleData';
import { BattleManager } from '../Battle/Managers/BattleManager';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
const { ccclass, property } = _decorator;

@ccclass('UIEnterGameLoad')
export class UIEnterGameLoad extends Component {

    @property([Sprite])
    public myAvatarArr: Array<Sprite> = [];
    @property([Label])
    public myNicknameArr: Array<Label> = [];
    @property([Label])
    public myPercentArr: Array<Label> = [];
    @property([Sprite])
    public mySelfBgArr: Array<Sprite> = [];
    @property([Label])
    public myLvArr: Array<Label> = [];



    @property([Sprite])
    public enemyAvatarArr: Array<Sprite> = [];
    @property([Label])
    public enemyNicknameArr: Array<Label> = [];
    @property([Label])
    public enemyPercentArr: Array<Label> = [];
    @property([Sprite])
    public enemySelfBgArr: Array<Sprite> = [];
    @property([Label])
    public enemyLvArr: Array<Label> = [];

    @property(Label)
    public tips: Label = null;

    @property(Label)
    public blueTeamCount: Label;
    @property(Label)
    public redTeamCount: Label;

    public tipsArr: Array<string> = [
        "AA AAA AAAA AAAA AAAA.",
        "AAAA AAAA AAA AAAAA AAAAA.", 
        "AAAA AAAA AAA AAA AAA AAAA.",
        "AAAAAA AAAA AAAA AAA AAAA AAAA.",
        "AAAAAA AAAA AAAA AAA AAA AAA AAAA AAA."
    ];
    private timer = null;
    private firstLoadingTimer = null;
    private percent_: number = 0;   //加载进度百分比
    private isGoToBattleScene: boolean = false; //是否已跳转战斗场景
    private tipsTimer = null;
    private overtimeSum:number = 0;  //超时时间

    onDisable() {
        EventManager.Instance.removeAll(this);
        clearInterval(this.timer);
        clearInterval(this.tipsTimer);
        clearInterval(this.firstLoadingTimer);
        this.percent_ = 0;
        this.isGoToBattleScene = false;
    }

    onEnable() {
        Constant.mCurScene = "Preload";
        EventManager.Instance.addListener(EventType.OnPercentForward, this.OnPercentForward, this);
    }

    async start2() {
        let this_ = this;
        this.tips.string = 'AAAAAAA...';
        // this.percent_ = Constant.loadBattleResPer / 2;
        clearInterval(this.firstLoadingTimer);
        // this_.tips.string = RandomUtil.randomArray(this_.tipsArr);
        // this.tipsTimer = setInterval(function () {
        //     this_.tips.string = RandomUtil.randomArray(this_.tipsArr);
        // }, 5000)

        MatchService.Instance.CloseUIMatchWait();  //关闭等待弹窗

        for (let i = 0; i < 3; i++) {
            this.myAvatarArr[i].node.active = false;
            this.enemyAvatarArr[i].node.active = false;

            // this.mySelfBgArr[i].node.active = false;
            // this.enemySelfBgArr[i].node.active = false;
        }

        await this.InitTeamUser(User.Instance.room.my, proto.Message.TeamType.My);
        await this.InitTeamUser(User.Instance.room.enemy, proto.Message.TeamType.Enemy);
       
        this.blueTeamCount.string = User.Instance.room.my.length + '';
        this.redTeamCount.string = User.Instance.room.enemy.length + '';

        this.overtimeSum = 0;
    
        if (BattleGlobal.battleMode == BattleMode.Battle) {  //对局模式
            //上传加载进度，需要等所有用户资源都加载完成
            this.timer = setInterval(function () {
                console.log('uploadProgress percent_=' + this_.percent_)
                this_.updateGameLoadProgress();
                this_.OvertimeValidate(); //超时校验
            }, 500);
        } else if (BattleGlobal.battleMode == BattleMode.Live) {  //观看直播模式
            this.timer = setInterval(function () {
                //加载资源，只需要当前用户的资源加载完成即可
                if (this_.percent_ >= 100) {
                    clearInterval(this_.timer);
                    // this_.ToBattleScene();
                    this_.close();
                    return;
                }
                this_.updateGameLoadProgress();
                this_.OvertimeValidate(); //超时校验
            }, 500);

        }
    }

    async startFirstResourceLoading() {
        this.tips.string = 'AAAAA...';

        for (let i = 0; i < 3; i++) {
            this.myAvatarArr[i].node.active = false;
            this.enemyAvatarArr[i].node.active = false;

            // this.mySelfBgArr[i].node.active = false;
            // this.enemySelfBgArr[i].node.active = false;
        }

        await this.InitTeamUser(User.Instance.room.my, proto.Message.TeamType.My);
        await this.InitTeamUser(User.Instance.room.enemy, proto.Message.TeamType.Enemy);
       
        this.blueTeamCount.string = User.Instance.room.my.length + '';
        this.redTeamCount.string = User.Instance.room.enemy.length + '';
        // let percent = 0;
        // this.firstLoadingTimer = setInterval(() => {
        //     if (Constant.preLoadEnd) {
        //         clearInterval(this.firstLoadingTimer);
        //         return;
        //     }
        //     percent = Constant.loadBattleResPer / 2;
        //     percent = percent > 48 ? 50 : percent;
        //     if (percent != this.percent_) {
        //         this.percent_ = percent;
        //         BattleService.Instance.SendPercentForward(this.percent_);
        //         console.log('=======send battle resource loading percent  value is : ', this.percent_);       
        //     }

        //     // for (let i = 0; i < 3; i++) {
        //     //     if (this.myAvatarArr[i].node.active == true) {
        //     //         percent = Constant.loadBattleResPer / 2;
        //     //         percent = percent > 48 ? 50 : percent;
        //     //         this.myPercentArr[i].string = percent + '%';
        //     //         this.enemyPercentArr[i].string = percent +'%';
        //     //     }
        //     // }
        //     // this.myPercentArr[0].string = percent++ + '%';
        // }, 1000);
    }

    /**
     * 超时校验
     */
    private OvertimeValidate(){
      this.overtimeSum += 500;
      if(this.percent_ <= 50 && this.overtimeSum > 35000) {  //进度低于50%并且超时35秒，重进
        //console.log('超时重进战斗================')
        Util.ToBattleScene(); //跳转到战斗服
      }
    }

    /**
     * 初始化队伍信息
     * @param roomUserList 
     * @param teamType 
     */
    private async InitTeamUser(roomUserList: proto.Message.INRoomUser[], teamType: proto.Message.TeamType) {
        let avatarArr = (teamType == proto.Message.TeamType.My ? this.myAvatarArr : this.enemyAvatarArr);
        let nicknameArr = (teamType == proto.Message.TeamType.My ? this.myNicknameArr : this.enemyNicknameArr);
        let lvArr = (teamType == proto.Message.TeamType.My ? this.myLvArr : this.enemyLvArr);
        // let selfBgArr = (teamType == proto.Message.TeamType.My ? this.mySelfBgArr : this.enemySelfBgArr);

        for (let i = 0; i < roomUserList.length; i++) {
            let roomUser = roomUserList[i];
            //console.log('roomUser.userId=' + roomUser.userId + '，cCharacterId=' + roomUser.cCharacterId)
            avatarArr[i].node.active = true;
            avatarArr[i].spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[roomUser?.cCharacterId]?.UpperBodyImg);
            nicknameArr[i].string = roomUser.nickName;
            lvArr[i].string = roomUser.user.character.level + 'A';

            // if (roomUser.userId == User.Instance.user.id) {
            //     selfBgArr[i].node.active = true;
            // }
        }
    }

    /**
   * 进度转发响应
   */
    private OnPercentForward(param: any): void {
        let response = param[0] as proto.BattleMessage.PercentForwardResponse;
        console.log("OnPercentForward: allUserLoadSucess=" + response.allUserLoadSucess + '，isGoToBattleScene=' + this.isGoToBattleScene);
        for (let i = 0; i < response.roomUserPercents.length; i++) {
            let percentForward = response.roomUserPercents[i];
            let userId = percentForward.userId;
            let percent = percentForward.percent;

            this.UpdateTeamUserPercent(userId as number, percent, proto.Message.TeamType.My);
            this.UpdateTeamUserPercent(userId as number, percent, proto.Message.TeamType.Enemy);
        }

        //全部用户资源加载成功
        if (response.allUserLoadSucess && !this.isGoToBattleScene) {
            this.isGoToBattleScene = true;
            // this.ToBattleScene();
            this.close();
        }
    }

    /**
     * 打开
     */
    public open() {
        BattleManager.Instance.hide3DCamera();
        this.start2();
        this.node.active = true;
    }

    /**
     * 关闭
     */
    public close() {
        BattleManager.Instance.show3DCamera();
        this.node.active = false;
    }

    /**
     * 跳转战斗场景
     */
    // private ToBattleScene(){
    //     director.loadScene('Map01');  //跳转战斗场景
    // }

    /**
     * 预加载战斗场景
     */
    // private preloadBattleScene(){
    //     let this_ =this;
    //     director.preloadScene('Map01', 
    //     function(completedCount: number, totalCount: number, item: any){
    //       let loadPraent = Math.round(completedCount / totalCount * 100);
    //       this_.percent_ = loadPraent;
    //     }, 
    //     function(error: Error, sceneAsset?: SceneAsset){
    //       //console.log('OnSceneLoaded')
    //       this_.percent_ = 100;
    //     });
    // }

    /**
     * 更新游戏加载进度
     */
    private updateGameLoadProgress() {
        if(BattleGlobal.isGameEndFlag){  //游戏结束
            this.close();
            return;
        }
        // //console.log('updateGameLoadProgress isReceiveServerFrame='+BattleData.isReceiveServerFrame+'，isGoToBattleScene='+this.isGoToBattleScene)
        // if (!BattleData.isReceiveServerFrame) {  //未收到服务器帧
        //     return;
        // }
        // console.warn('updateGameLoadProgress percent_='+this.percent_+'，isGoToBattleScene='+this.isGoToBattleScene+'，executeFrameId='+BattleData.executeFrameId+'，newFrameId='+BattleData.newFrameId)
        if(this.isGoToBattleScene){
            return;
        }
        //战斗加载进度
        let battlePercent = 0;
        if(BattleManager.Instance){
            battlePercent = BattleManager.Instance.percent_ / 2;
            // battlePercent = Constant.loadBattleResPer / 2;
        }

        // if(BattleGlobal.isStandaloneFlag){  //单机模式
        //   //console.log('单机模式 executeFrameId='+BattleData.executeFrameId+'，newFrameId='+BattleData.newFrameId+'，currentFramId='+BattleData.currentFramId)
        // }
        //追帧进度
        let percent = 0;
        if (BattleData.newFrameId < 1) {    
            percent = 0;
        } else if (BattleData.executeFrameId > 0) {
            console.log('BattleData.executeFrameId : ', BattleData.executeFrameId, ' redundantFrameCount : ', BattleData.redundantFrameCount, ' newFrameId : ', BattleData.newFrameId);
            percent = ((BattleData.executeFrameId + BattleData.redundantFrameCount + 1)  / BattleData.newFrameId) * 100  / 2;
        }
        let currentPercent = Math.round(battlePercent + percent);   //当前进度 战斗加载进度 + 追帧进度
        if(currentPercent > this.percent_){
            this.percent_ = currentPercent > 100 ? 100 : currentPercent;
            console.log('updateGameLoadProgress percent_='+this.percent_+'，executeFrameId='+BattleData.executeFrameId+'，newFrameId='+BattleData.newFrameId)
            BattleService.Instance.SendPercentForward(this.percent_);            
        }
    }




    /**
     * 更新队伍用户加载进度
     * @param userId 
     * @param percent 
     * @param teamType 
     */
    private UpdateTeamUserPercent(userId: number, percent: number, teamType: proto.Message.TeamType) {
        let roomUserList = teamType == proto.Message.TeamType.My ? User.Instance.room.my : User.Instance.room.enemy;
        let percentNameArr = (teamType == proto.Message.TeamType.My ? this.myPercentArr : this.enemyPercentArr);
        for (let i = 0; i < roomUserList.length; i++) {
            let roomUser = roomUserList[i];
            // //console.log(roomUser.userId +'=='+ userId +'==='+ (percentName+(i+1)))
            if (roomUser.userId == userId) {
                percentNameArr[i].string = percent + '%';
            }
        }
    }

    onDestroy() {

    }
}

