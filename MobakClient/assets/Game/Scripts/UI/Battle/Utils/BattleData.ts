import { BattleService } from "../../../Services/BattleService";
import { OptType } from "../enums/OptType";
import proto from '../../../../Proto/proto.js';
import { HandlerFrameResult } from "../enums/HandlerFrameResult";
import { LocalStorageUtil } from "../../../Utils/LocalStorageUtil";
import { User } from "../../../Models/User";
import { BattleManager } from "../Managers/BattleManager";
import { AniState } from "../enums/AniState";
import { Creature } from "../Enities/Creature";
import { DataManager } from "../../../Managers/DataManager";
import { TeamType2 } from "../enums/TeamType2";
import { BattleContext } from "../Models/BattleContext";
import { TargetType } from "../enums/TargetType";
import { CharacterManager } from "../Managers/CharacterManager";
import { BattleGlobal } from "./BattleGlobal";
import { BuffEffect } from "../enums/BuffEffect";
import { CreatureManager } from "../Managers/CreatureManager";
import { SkillResult } from "../enums/SkillResult";
import { SkillType } from "../enums/SkillType";
import { NetConfig } from "../../../Network/NetConfig";
import { NetClientBattle } from "../../../Network/Battle/NetClientBattle";
import { MathUtil } from "../../../Utils/MathUtil";
import { BattleMode } from "../enums/BattleMode";
import { TipsManager } from "../../TipsManager";
import { Util } from "../../../Utils/Util";
import { StateHandleManager } from "../StateRecord/StateHandleManager";
import { StateData } from "../StateRecord/StateData";
import { HashMap } from "../../../../../Scripts/Utils/HashMap";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { LogicRenderConvert } from "./LogicRenderConvert";
import { RandomUtil } from "./RandomUtil";
import { LogUtil } from "../../../Log/LogUtil";
import { UISkillSlots } from "../Skill/UISkillSlots";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { EffectController } from "../Effects/EffectController";
import { SkillStatus } from "../enums/SkillStatus";

export class BattleData {

    //key：帧id  value：玩家操作map
    public static allFrameHandles: HashMap = new HashMap();   //服务端认证所有的帧操作 AAAA AAAA AA frameA
    //key：帧id  value：玩家操作集合 
    public static clientPredictionFrameHandles: HashMap = new HashMap();   //客户端预测帧操作 AAAappAA AAAA

    private static repairWaitTime: number = NetConfig.frameTime;  //补帧等待毫秒数
    private static currentRepairTime: number = 0;  //当前执行补帧毫秒数

    public static frameHandle = new proto.BattleMessage.FrameHandle();  //玩家帧操作对象
    public static handleFrameId: number = -1;  //已经处理的帧
    public static executeFrameId: number = -1;  //已经执行的帧
    // private static liveNotExecuteFrameCount:number = 0;  //直播未执行帧数
    public static newFrameId: number = -1;  //最新帧
    // private static sendFrameId: number = -1;   //当前发送的帧id
    public static isReceiveServerFrame: boolean = false;  //是否收到服务器的帧
    public static redundantFrameCount:number = 0;  //冗余帧数量
    public static predictionExecuteFrameId: number = -1;  //预表现已经执行的帧
    public static lastSkillId: number = 0;
    public static skillStartTime: number = 0;
    public static subsequentIndex: number = 0;

    public static init(skipClearFrames:boolean=false) {
        this.isReceiveServerFrame = false;
        this.newFrameId = -1;
        this.executeFrameId = -1;
        this.handleFrameId = -1;
        this.predictionExecuteFrameId = -1;
        if(!skipClearFrames){
            this.allFrameHandles.clear();   //清空所有的帧, AA frameA AAA
        }
        this.clientPredictionFrameHandles.clear();
    }

    // added by kky1106 for ram test
    public static clear(){
        this.allFrameHandles.clear(); 
        this.clientPredictionFrameHandles.clear();
    }
    // ---end

    public static lastExecuteTime = Date.now();
    public static lastExecuteTime2 = Date.now();

    /**
     * 恢复帧数据
     */
    public static recoverFrameData() {
        let allFrameHandlesStr = LocalStorageUtil.GetItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id);
        if (allFrameHandlesStr) {  //恢复进度            
            BattleData.allFrameHandles.data = JSON.parse(allFrameHandlesStr).map || {};
            
        }
        
        if(BattleGlobal.isStandaloneFlag){  //单机模式 
           this.newFrameId = 0;
           let keys = BattleData.allFrameHandles.keys();
           if(keys){
            let maxKey:number = 0;
            for(let key of keys){
              let k = Number(key);
              if(k > maxKey){
                maxKey = k;
              }
            }
            this.newFrameId = maxKey;
           }

           
        }        
    }

    /**
     * 补帧响应
     */
    public static OnRepairFrame(param: any): void {
        console.log('On repair frame')
        let response = param as proto.BattleMessage.RepairFrameResponse;
        let len = response.repairFrames.length;
        for (let i = 0; i < len; i++) {
            let repairFrame = response.repairFrames[i];            
            BattleData.allFrameHandles.put(repairFrame.frame, repairFrame.userFrameHandleMap || {});
        }
    }

    /**
     * 获取补帧结束帧
     * @param startFrameId 起始帧
     */
     private static GetEndFrameId(startFrameId: number): number {
        let endFrameId = startFrameId;
        while(!BattleData.allFrameHandles.contains(endFrameId) && endFrameId < this.newFrameId){
          endFrameId++;  
        }
        return endFrameId - 1;
    }

    public static lastReceiveFrameTime = Date.now();
    private static lastExecuteTime4 = Date.now();
    /**
    * 帧操作响应 frameAAAA
    */
    public static OnFrameHandle(param: any) {
        // console.log('On frame handle')
        this.lastReceiveFrameTime = Date.now();
        // console.log('receive frame time : ', Date.now() - this.lastExecuteTime4);
        this.lastExecuteTime4 = Date.now();
        let response = param as proto.BattleMessage.FrameHandleResponse;
        let frameId = response.frame as number;

        if(frameId % 50 == 0){
            // console.log('===OnFrameHandle frameId='+frameId)
        }

        if (this.newFrameId < frameId) {
            this.newFrameId = frameId;
        }

        this.isReceiveServerFrame = true;

        //已经处理的帧
        if (frameId <= this.handleFrameId) {
            return;
        }

        this.allFrameHandles.put(frameId, response.userFrameHandleMap || {});
        // console.log("===On Frame Handle===" + frameId + " : " + JSON.stringify(response.userFrameHandleMap));
    }

    /**
     * 游戏进度恢复效验
     */
    private static GameProgressRecoveryValidate(){
        if (BattleGlobal.isGameEndFlag) {  //游戏结束
            BattleManager.Instance.uiGameProgressRecovery.hide();
            return;
        }
        
        let cha = this.newFrameId - this.handleFrameId;
        if (cha > 30) {
            BattleManager.Instance.uiGameProgressRecovery.show();
            
            // console.log('GameProgressRecoveryValidate newFrameId='+this.newFrameId+'，handleFrameId='+this.handleFrameId+'，executeFrameId='+this.executeFrameId
            //     +'，predictionExecuteFrameId='+this.predictionExecuteFrameId+'，不存在帧数据='+(!BattleData.getFrameData(this.handleFrameId + 1))
            // )
        } else {
            BattleManager.Instance.uiGameProgressRecovery.hide();
        }        
    }

    /**
     * 补帧效验
     * @param handlerFrameResult 
     * @return  是否补帧了
     */
    public static RepairFrameRequest(handlerFrameResult: HandlerFrameResult, waitTime: number): boolean {
        if(BattleGlobal.isStandaloneFlag){  //单机模式则退出
            return false;
        }
        if (handlerFrameResult == HandlerFrameResult.NoFrameData) {  //丢帧了
            // let gapFrameCount = BattleData.newFrameId - BattleData.executeFrameId;  //差距帧数量
            if (this.currentRepairTime <= 0) {
                // if(gapFrameCount > 1){    
                //补帧请求
                let start = this.handleFrameId + 1;
                let end = this.GetEndFrameId(start);
                if (start > end) {
                    return;
                }
                BattleService.Instance.SendRepairFrame(start, end);
                this.currentRepairTime = this.repairWaitTime;
                console.log('补帧请求 start=' + start + '，end=' + end + '，handleFrameId=' + this.handleFrameId)
            } else {
                this.currentRepairTime -= (waitTime <= 0 ? 1 : waitTime);
            }
            return true;
        }else{  //未丢帧
            this.currentRepairTime = 0;
            return false;
        }
    }

    /**
     * 直播帧响应
     * @param param 
     */
    public static OnLiveFrame(param: any) {
        console.log('On live frame')
        let response = param as proto.BattleMessage.LiveFrameResponse;
        let liveFrames = response.liveFrames;
        for (let i = 0; i < liveFrames.length; i++) {
            let liveFrame = liveFrames[i];
            let frameId = liveFrame.frame as number;

            let frameMap = liveFrame.userFrameHandleMap || {};
            console.log("===put Frame 4===" + JSON.stringify(frameMap));
            this.allFrameHandles.put(liveFrame.frame, frameMap);

            if (this.newFrameId < frameId) {
                this.newFrameId = frameId;
            }
        }
        this.isReceiveServerFrame = true;
    }

    public static lastTime = Date.now();
    public static lastAngle = 0;
    /**
    * 采集玩家操作
    */
    public static CapturePlayerOpts(): void {
        // console.log('===capture player opts===' + BattleGlobal.isStandaloneFlag)
        // if (Date.now() - this.lastTime > 70) {
        //     console.log('capture frame opts time overload :', Date.now() - this.lastTime);
        // }
        this.lastTime = Date.now();
        this.GameProgressRecoveryValidate();  //游戏进度恢复效验
        let userId = User.Instance.user.id;
        this.frameHandle.userId = userId;
        let currentCharacter = BattleManager.Instance.currentCharacter;

        if(!BattleGlobal.isStandaloneFlag){  //非单机             
            //预测  
            // this.DoPrediction(undefined);               

            //无操作、玩家死亡
            if (this.frameHandle.opt == OptType.None || (this.frameHandle.opt != OptType.LjResu && this.frameHandle.opt != OptType.handGameOver && this.frameHandle.opt != OptType.BuyItem && currentCharacter.IsDeath)) {
                this.ResetFrameHandleData();
                return;
            }
            let myFrameHandle = new proto.BattleMessage.FrameHandle(this.frameHandle);
            if (myFrameHandle.opt == OptType.Rocker) {
                // console.log('move data : ', myFrameHandle.optValue1 + ' ' + myFrameHandle.optValue4);
            }
            //摇杆操作则本地执行
            if(myFrameHandle.opt == OptType.Rocker && !currentCharacter.IsDeath){  //摇杆操作、未死亡
                this.DoHandlerFrameHandle(currentCharacter, myFrameHandle, true);
                // let angle = this.frameHandle.optValue1 || 0;
                //     angle = BattleGlobal.AngleRangeHandle(Math.round(currentCharacter.teamType2 == TeamType2.Red ? angle + 180 : Math.abs(angle)))               
                // // currentCharacter.RotateHandle(angle, false, true);
                // currentCharacter.Move(angle, currentCharacter.attributes.Speed.toNumber(), false, true, undefined);
                // currentCharacter.SetAnim(AniState.Move, true);

                myFrameHandle.optValue2 = LogicRenderConvert.RenderToLogic_Value(currentCharacter.renderPosition.x);
                myFrameHandle.optValue3 = LogicRenderConvert.RenderToLogic_Value(currentCharacter.renderPosition.y);
                myFrameHandle.optValue4 = LogicRenderConvert.RenderToLogic_Value(currentCharacter.renderPosition.z);
                myFrameHandle.optValue5 = 1;
            }
            //发送操作
            // setTimeout(function(){
                BattleService.Instance.SendFrameHandle(myFrameHandle);         
            // }, RandomUtil.limit2(0, 50))
            // console.log((this.newFrameId + 1)+'实际自己角度='+myFrameHandle.optValue1)   
            this.ResetFrameHandleData();
        }else{  //单机，客户端帧演算
            //无操作、玩家死亡
            // if(!NetClientBattle.Instance.connected){  //未连接
            //     return;
            // }
            // console.log("===CapturePlayerOpts===" + this.frameHandle);

            if (this.frameHandle.opt == OptType.None || (this.frameHandle.opt != OptType.LjResu && this.frameHandle.opt != OptType.handGameOver && this.frameHandle.opt != OptType.BuyItem && currentCharacter.IsDeath)) {
                this.ResetFrameHandleData();
            }
            let userFrameHandleMap = {};
            if(this.frameHandle.opt != OptType.None){
                let userFrameHandle = new proto.BattleMessage.UserFrameHandle({frameHandles : [new proto.BattleMessage.FrameHandle(this.frameHandle)]});
                userFrameHandleMap[userId as number] = userFrameHandle;
            }
            this.allFrameHandles.put(this.newFrameId, userFrameHandleMap || {}); //收到帧保存起来
            this.newFrameId++;
            this.ResetFrameHandleData();
        } 
    }

    /**
    * Predict
    * The AI predicts its own actions based on real-time operations from the client.
    * The AI predicts other players' actions based on their most recent 1 frame of operation.
     */

    
   /**
         AA
        AAA AAA AAAAAA AAA AAA AAAA.
        AA AAAA AAA AA 1 AAA AAA AAAA AA.
     */
    public static DoPrediction(predictionFrameId:number) {
        console.log("===DoPrediction===" + predictionFrameId);
        if (!this.isExecutenNewFrame()) {  //没有执行到最新的帧
            return;
        }
        if(!predictionFrameId){
            predictionFrameId = this.newFrameId + 1;
        }
        if(this.clientPredictionFrameHandles.contains(predictionFrameId)){  //已存在预测帧          
          let cjFrameId = predictionFrameId - this.newFrameId;
          if(cjFrameId >= BattleGlobal.preperformanceFrameCount){  //超出预测帧数量则退出
            return;
          }
          predictionFrameId += 1;
          this.DoPrediction(predictionFrameId);
          return;
        }        
        let userId = User.Instance.user.id;
        let userFrameHandleMapRes:{ [k: number]: proto.BattleMessage.IUserFrameHandle } = {};
        let userFrameHandleMap = BattleData.getFrameData(this.newFrameId); //最新帧数
        
        //预测其他玩家操作
        let characterList = CharacterManager.Instance.characterList;
        for (let i = 0; i < characterList.length; i++) {  //遍历所有英雄
            let character = characterList[i];        
            if(character.isAiControlFlag){  //ai控制中
                if(character.aniState == AniState.Move){
                    // console.log('机器人预测00000000============')                    
                    let newDegree = character.lastMoveAngle;  //上次移动角度
                    let fh = new proto.BattleMessage.FrameHandle();
                    fh.opt = OptType.Rocker;
                    fh.optValue1 = newDegree;  //角度
                    let userFrameHandle = new proto.BattleMessage.UserFrameHandle({frameHandles : [fh]});
                    userFrameHandleMapRes[character.user.id as number] = userFrameHandle;
                }
            }else if(character.user.id == userId){  //是自己
                continue;
            }else { // Other players, predicting ahead by a certain number of frames               
               if (userFrameHandleMap) {            
                // console.log('其他人预测111111111============')
                 let userFrameHandle = userFrameHandleMap[character.user.id as number];
                 if(!userFrameHandle || !userFrameHandle.frameHandles || userFrameHandle.frameHandles.length < 1){
                    // console.log('其他人预测22222222============')
                   continue;
                 }
                 let frameHandles = userFrameHandle.frameHandles;
                 let fh = frameHandles[frameHandles.length - 1] as proto.BattleMessage.FrameHandle;  //最后一次操作
                 if (frameHandles.length == 1 && fh && fh.opt == OptType.Rocker) {  //是摇杆操作
                   let userFrameHandle = new proto.BattleMessage.UserFrameHandle({frameHandles : frameHandles});
                   userFrameHandleMapRes[character.user.id as number] = userFrameHandle;
                //    console.log('其他人预测33333333============')
                   break;
                 }              
               }           
            }
        } 
        this.clientPredictionFrameHandles.put(predictionFrameId, userFrameHandleMapRes);
    }

    /**
     * 预表现自己的旋转
     */
    public static DoPredictionMyRotate() {
        //预表现自己的旋转
        let currentCharacter = BattleManager.Instance.currentCharacter;
        if (!currentCharacter.SkillMgr?.ValidateSkillActionPlayEnd(true) || !currentCharacter.isCanMove 
            || currentCharacter.battleAttribute.CanMoveCount > 0 
            || currentCharacter.SkillMgr?.GetSkillCastIsOnlyRotate()) {  //技能动作是否播完、不能移动
            return;
        }
        if(this.frameHandle.opt == OptType.Rocker && !currentCharacter.IsDeath){  //摇杆操作、未死亡
            let angle = this.frameHandle.optValue1 || 0;
            angle = BattleGlobal.AngleRangeHandle(Math.round(currentCharacter.teamType2 == TeamType2.Red ? Math.abs(angle) : Math.abs(angle)));
            currentCharacter.RotateHandle(angle, true, true);
        }
    } 

    // private static currentPredictionCount:number = 0; //当前移动预表现数量
    /**
     * 执行预表现（只预表现移动）
     * 使用预表现算法，预表现所有玩家，只改渲染数据，暂时只预表现移动，前提是自己的已经追上了，
     * 预表现自己是根据客户端的实时操作进行预演。
     * 预表现其它玩家是根据玩家最近n帧操作进行预演。
     */
   /* public static DoPrediction() {
        let currentCharacter = BattleManager.Instance.currentCharacter;
        if (!this.isExecutenNewFrame() || !currentCharacter) {  //没有执行到最新的帧
            return;
        }
        if (this.executeFrameId == this.newFrameId) {  //执行到最新帧效验预表现帧数量
            let count = Math.floor(NetConfig.frameTime / BattleGlobal.fastestWaitTime);  //1个逻辑帧是4个移动预表现
            if(this.currentPredictionCount >= count * BattleGlobal.preperformanceFrameCount){
                this.currentPredictionCount = 0;
                return;
            }
            this.currentPredictionCount++;
        }
        // console.log('DoPrediction')
        
        //预表现自己的旋转
        // if(this.frameHandle.opt == OptType.Rocker && !currentCharacter.IsDeath){  //摇杆操作、未死亡
        //     let angle = this.frameHandle.optValue1 || 0;
        //     angle = BattleGlobal.AngleRangeHandle(Math.round(currentCharacter.teamType2 == TeamType2.Red ? angle + 180 : Math.abs(angle)));
        //     currentCharacter.RotateHandle(angle, true, true);
        // }


        //预表现自己
        if(this.frameHandle.opt == OptType.Rocker && !currentCharacter.IsDeath){  //摇杆操作、未死亡
          this.DoHandlerFrameHandle(currentCharacter, this.frameHandle, true);
        }

        //预表现其它玩家
        let characterList = CharacterManager.Instance.characterList;
        for (let i = 0; i < characterList.length; i++) {  //遍历所有英雄
            let character = characterList[i];
            if(character.user.id == currentCharacter.user.id){  //是自己
                continue;
            }
            if(character.user.isRobot){  //机器人
                if(character.aniState == AniState.Move){                    
                    let newDegree = character.lastMoveAngle;  //上次移动角度
                    character.RotateHandle(newDegree);
                    character.Move(newDegree, character.attributes.Speed.toNumber(), true);
                }
            }else { //真人，往前推演帧数
              for(let j = 0; j < BattleGlobal.preperformanceFrameCount; j++){   
               let userFrameHandleMap = BattleData.getFrameData(this.newFrameId - j); //最新帧数
               if (userFrameHandleMap) {            
                 let userFrameHandle = userFrameHandleMap[character.user.id];
                 if(!userFrameHandle || !userFrameHandle.frameHandles || userFrameHandle.frameHandles.length < 1){
                   continue;
                 }
                 let frameHandles = userFrameHandle.frameHandles;
                 let fh = frameHandles[frameHandles.length - 1] as proto.BattleMessage.FrameHandle;  //最后一次操作
                 if (fh && fh.opt == OptType.Rocker) {  //是摇杆操作
                   this.DoHandlerFrameHandle(character, fh, true);
                   break;
                 }              
               }
              }
            }
        }     
    }*/


    public static lastExecuteTime3 = Date.now();
    /**
     * 执行帧操作
     * @param isPrediction 是否预表现
     * @description AAAAA AA A(frame)AAA AAAA.
     */
    public static DoHandlerFrame(userFrameHandleMap: { [k: number]: proto.BattleMessage.IUserFrameHandle }, frameHandle:proto.BattleMessage.FrameHandle, isPrediction: boolean) {
        // console.log("====DoHandlerFrame===" + JSON.stringify(userFrameHandleMap));
        // if (Date.now() - this.lastExecuteTime3 > 70) {        
            // console.log('move data : do handler frame time : ', Date.now() - this.lastExecuteTime3);
        // }
        this.lastExecuteTime3 = Date.now();

        if (BattleGlobal.isGameEndFlag) {  ///AAAAAA
            return;
        }
        //同步英雄 AAA AAAAAA
        let characterList = CharacterManager.Instance.characterList;
        for (let i = 0; i < characterList.length; i++) {  //遍历所有英雄 AAAA AAAA
            let character = characterList[i];
           if(userFrameHandleMap){
               let userFrameHandle = userFrameHandleMap[character.user.id as number];
               //不存在操作 AAA AAAA AAA
               if(!userFrameHandle || !userFrameHandle.frameHandles || userFrameHandle.frameHandles.length < 1){
                   this.DoHandlerFrameHandle(character, null, isPrediction);
                   continue;
               }
               let frameHandles = userFrameHandle.frameHandles;
               for (let j = 0; j < frameHandles.length; j++) {  //遍历所有操作
                   let fh = frameHandles[j];
                //    console.log(j + "====DoHandlerFrame according userFrameHandleMap===" + character.user.nickname + " : " + JSON.stringify(fh) + " : " + isPrediction);
                   this.DoHandlerFrameHandle(character, fh, isPrediction);
               }
           } else if(frameHandle && frameHandle.userId == character.user.id){
                // console.log("j + ====DoHandlerFrame according frameHandle===" + frameHandle);
                this.DoHandlerFrameHandle(character, frameHandle, isPrediction);
                break;
           }
            
        }
    }

    private static lastExecuteTime5 = Date.now();
    private static executeCount = 0;
    private static executeTotalTime = 0;

    private static DoHandlerFrameHandle(character:Creature, frameHandle: proto.BattleMessage.IFrameHandle, isPrediction: boolean){
        let isMove = (character.aniState == AniState.Move);
        // console.log("BattleData.DoHandlerFrameHandle(): character = ", character, "frameHandle = ", frameHandle, "isPredection = ", isPrediction, "isMove = ", character.aniState == AniState.Move);
        if (!isPrediction && character.IsDeath) {  //已经死亡 AA AAAA
          character.newExistOptFrameId = this.executeFrameId;
        }
        let inventory = character? character.node.getChildByName("Inventory"): null;
        if (!frameHandle || frameHandle.opt == OptType.None) {  //用户无操作 AAA AAAA AAA
            // if (character.isAiControlFlag) {  //ai控制中
            //     continue;
            // }
            // if (isPrediction) {
            //     return;
            // }
            let notHandleFrameCount;
            if (Constant.IsUsePhysicsMove) {
                notHandleFrameCount = 0;
            } else {
                notHandleFrameCount = (!BattleGlobal.isStandaloneFlag && (!character.user || character.user.id != User.Instance.user.id)) ? BattleGlobal.aniPredictionFrameCount2 : BattleGlobal.aniPredictionFrameCount;
            }
            
            if (character.notHandleFrameCount > notHandleFrameCount) {
                
                if (isMove && !character.IsFollowingCaster) {
                    
                    console.log('===用户昵称：' + character.user.nickname + '，停止动画，是否预表现=' + isPrediction + ',logicPosition=', character.logicPosition)
                    character.SetAnim(AniState.Idle, true);
                    if (Constant.IsUsePhysicsMove) {
                        character.moveVec.set(0, 0, 0);
                        character.isMove = false;
                    }
                }
                character.notHandleFrameCount = 0;
            } else {
                // if (!isPrediction) {
                if(inventory) {
                    inventory.active = true;
                }
                    
                    character.notHandleFrameCount++;
                // }
            }
        } else {
            character.notHandleFrameCount = 0;
            if (!isPrediction) {  //非预表现
                character.newExistOptFrameId = this.executeFrameId;
            }
            if (frameHandle.opt != OptType.LjResu && frameHandle.opt != OptType.handGameOver && frameHandle.opt != OptType.BuyItem && character.IsDeath) {  //非立即复活，已经死亡
                return;
            }
            
            //记录存在操作帧 
            // if (frameHandle.opt != OptType.None) {
            //     character.newExistOptFrameId = this.executeFrameId;
            // }
            //摇杆操作
            if (frameHandle.opt == OptType.Rocker) {
                if(!isPrediction){
                    character.aiHeroSkillMoveTarget.isMoveTargetFlag = false;   //取消ai移动到目标
                }

                //取消回城buff
                if (!isPrediction && character.EffectMgr.HasEffect(BuffEffect.HuiCheng)) {   //存在回城buff
                    character.EffectMgr.RemoveEffect(BuffEffect.HuiCheng);
                }
                //取消ai自动buff
                if (!isPrediction && character.EffectMgr.HasEffect(BuffEffect.ZiDong) 
                    && BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree) {   //存在ai自动buff
                    character.EffectMgr.RemoveEffect(BuffEffect.ZiDong);
                }
                
                if (!character.SkillMgr.ValidateSkillActionPlayEnd(true) || !character.isCanMove || character.battleAttribute.CanMoveCount > 0) {  //技能动作是否播完、不能移动
                    return;
                    
                }                    
                //是否更新渲染移动 
                let isUpdateRendering: boolean = true;      
                //是否更新渲染旋转 
                let isUpdateRenderingRotate:boolean = true;
               if (!isPrediction && this.executeFrameId == this.predictionExecuteFrameId) {  //非预表现
                    //效验当前用户预表现操作和服务器下发权威的操作是否一致
                    let userFrameHandleMapRes:{ [k: number]: proto.BattleMessage.IUserFrameHandle } = this.clientPredictionFrameHandles.get(this.executeFrameId);
                    if(userFrameHandleMapRes){
                        let userFrameHandle = userFrameHandleMapRes[character.user.id as number];
                        if(userFrameHandle){
                            let frameHandles = userFrameHandle.frameHandles;
                            if(frameHandles && frameHandles.length > 0){
                                let fh = frameHandles[0];
                                if(fh.optValue1 == frameHandle.optValue1){  //预表现成功
                                    isUpdateRendering = isUpdateRenderingRotate = false;
                                } 
                                // if(character.user.id == User.Instance.user.id){
                                //     if(!isUpdateRendering){
                                //         // console.log('用户id=' + character.user.id +'，预表现成功==，不更新渲染。optValue1='+fh.optValue1);
                                //     }else{
                                //         console.log('帧=' + this.executeFrameId +'，预测帧='+this.predictionExecuteFrameId+'，预表现失败，更新渲染。预测 optValue1='+fh.optValue1
                                //             +'，实际 optValue1='+frameHandle.optValue1
                                //         );
                                //     }
                                // }                      
                            }
                        }
                    }                    
                }

                if(character.user.id == User.Instance.user.id && this.isExecutenNewFrame()){  //是自己并且执行到最新帧，不更新旋转
                    isUpdateRenderingRotate = false;
                    if(!isPrediction && !BattleGlobal.isStandaloneFlag){  //权威输入+联网，不更新渲染移动
                        isUpdateRendering = false;
                    }
                }

                // if(!isPrediction && !BattleGlobal.isStandaloneFlag && character.user.id == User.Instance.user.id){  //非预测非单机执行是自己                    
                //     isUpdateRendering = false;
                //     isUpdateRenderingRotate = false;
                // }

                // if(character.user.id == User.Instance.user.id){
                //     console.log('帧=' + this.executeFrameId +'执行，预测='+isPrediction+'，更新旋转='+isUpdateRenderingRotate
                //         +'，isStandaloneFlag='+BattleGlobal.isStandaloneFlag);
                // }
                

                let angle = frameHandle.optValue1 || 0;
                if(!character.isAiControlFlag){  //非ai控制中
                    angle = BattleGlobal.AngleRangeHandle(Math.round(character.teamType2 == TeamType2.Red ? Math.abs(angle) : Math.abs(angle)))
                }
                //技能释放中不能移动只能旋转
                let skill = character.SkillMgr.GetSkillCastIsOnlyRotate();
                if (skill) {
                    if(isPrediction){
                        return;
                    }
                    isUpdateRenderingRotate = true;
                    // console.log('skillRotate angle='+angle+',lastAngle='+character.lastSkillRotateAngle)
                    //旋转技能方向粘帧
                    if(character.lastSkillRotateAngle != -1){   //上次有操作，则能每帧旋转控制最大移动角度中
                      let cha  = 0;  
                      if(angle > character.lastSkillRotateAngle){
                        cha = angle - character.lastSkillRotateAngle;
                        if(cha > BattleGlobal.rotateFrameMoveMaxAngle){
                          if(cha > 180){
                            angle = character.lastSkillRotateAngle - BattleGlobal.rotateFrameMoveMaxAngle;
                          }else{
                            angle = character.lastSkillRotateAngle + BattleGlobal.rotateFrameMoveMaxAngle;
                          }
                        }
                      }else{
                        cha = character.lastSkillRotateAngle - angle;
                        if(cha > BattleGlobal.rotateFrameMoveMaxAngle){
                          if(cha > 180){
                            angle = character.lastSkillRotateAngle + BattleGlobal.rotateFrameMoveMaxAngle;
                          }else{
                            angle = character.lastSkillRotateAngle - BattleGlobal.rotateFrameMoveMaxAngle;
                          }
                        }
                      }
                    }
                    console.log('skillRotate22 angle='+angle)
                    angle = BattleGlobal.AngleRangeHandle(Math.round(angle));
                    
                    character.RotateHandle(angle, isPrediction, isUpdateRenderingRotate, undefined);
                    skill.Context.dirDegree = angle;  //更新技能的方向
                } else {
                    if(!isPrediction){
                            character.RotateHandle(angle, isPrediction, isUpdateRenderingRotate);
                        }
                    let logicX;
                    let logicY;
                    let logicZ;
                    let isReadStateValueFlag:boolean = (frameHandle.optValue5 == 1);  //是否读取状态值
                    let isCalculationPredictionStateFlag:boolean = false;  //是否计算预测状态
                    if(isReadStateValueFlag){
                      logicX = frameHandle.optValue2;
                      logicY = frameHandle.optValue3;
                      logicZ = frameHandle.optValue4;
                    }else if(isPrediction && !BattleGlobal.isStandaloneFlag 
                         && character.user.id == User.Instance.user.id){      //预测并且非单机并且是自己并且追到最新帧                  
                            isCalculationPredictionStateFlag = true;
                    }

                // if(character.user.id == User.Instance.user.id){
                //     console.log('帧=' + this.executeFrameId +'执行，预测='+isPrediction+'，更新旋转='+isUpdateRenderingRotate
                //         +'，isStandaloneFlag='+BattleGlobal.isStandaloneFlag+'，更新渲染移动='+isUpdateRendering+'，是否读取状态值='+isReadStateValueFlag
                //     +'，是否计算预测状态='+isCalculationPredictionStateFlag);
                // }
                    if(inventory) inventory.active = false;
                    if(character === BattleManager.Instance.currentCharacter){
                      console.log(`[FRAME] frameId=${this.executeFrameId} pred=${isPrediction?1:0} stateVal=${isReadStateValueFlag?1:0} predState=${isCalculationPredictionStateFlag?1:0} angle=${angle} optV2/3/4=(${frameHandle.optValue2|0},${frameHandle.optValue3|0},${frameHandle.optValue4|0}) optV5=${frameHandle.optValue5} preLP=(${character.logicPosition.x|0},${character.logicPosition.z|0}) preRP=(${LogicRenderConvert.RenderToLogic_Value(character.renderPosition.x)|0},${LogicRenderConvert.RenderToLogic_Value(character.renderPosition.z)|0}) standalone=${BattleGlobal.isStandaloneFlag?1:0}`);
                    }
                    character.Move(angle, character.attributes.Speed.toNumber(), isPrediction, isUpdateRendering, undefined, logicX, logicY, logicZ, isReadStateValueFlag, isCalculationPredictionStateFlag);
                    let duration = Date.now() - this.lastExecuteTime5;
                    this.executeCount++;
                    this.executeTotalTime += duration;
                    if (this.executeCount == 10) {
                        this.executeCount = 0;
                        this.executeTotalTime = 0;
                    }
                    this.lastExecuteTime5 = Date.now();

                    if(character.isAiControlFlag){  //ai控制中
                        let ai = character.AI.ai;
                        if(ai && (ai.aiState == Constant.AIState.pathWay) || (ai.aiState == Constant.AIState.targetMove) ||
                                 (ai.aiState == Constant.AIState.returningCity)){
                                    if(inventory) inventory.active = true;
                            character.SetAnim(AniState.Move, true);
                        }

                    }else{
                        // Blocked by kky1106 origin code
                        // if (!isMove && !character.SkillMgr.GetSkillPlayingCanMoveNoChangeAni()) {   //非播放状态
                        //     //console.log('Move 执行，是否预表现='+isPrediction+'，速度='+character.attributes.Speed+',angle='+angle+'，动作='+AniState[character.aniState])
                        //     character.SetAnim(AniState.Move, true);
                        // }
                        // ---end

                        // Added by kky1106                       
                        // if ((!isMove || (character.mSkeletonAnimation && character.mSkeletonAnimation.getState("Move") && !character.mSkeletonAnimation.getState("Move").isPlaying)) && !character.SkillMgr.GetSkillPlayingCanMoveNoChangeAni()) {   //非播放状态
                        if (!isMove && !character.SkillMgr.GetSkillPlayingCanMoveNoChangeAni()) {   //非播放状态
                            //console.log('Move 执行，是否预表现='+isPrediction+'，速度='+character.attributes.Speed+',angle='+angle+'，动作='+AniState[character.aniState])
                            if(character.user?.nickname == "AA00100")console.log("===Do Move By Key===");
                            

                            // added by vincent at 04/02/2026
                            /**
                             * @description aim for character's rotate running while he casts the fourth skill(Lucian)
                             */
                            let _skillDefine = character.SkillMgr.Skills.find(( skill ) => {
                                if(skill && skill.Define.RotateAttack) {
                                    return skill;
                                }
                            })
                            console.log("BattleData.DoHandlerFrameHandle.Opttype.UIRocker: context.dirDegree = ", angle, "character.lastSkillCastDegree = ", character.lastSkillCastDegree);
                            console.log("BattleData.DoHandlerFrameHandle.deltaDegree = ", angle -character.lastSkillCastDegree);
                            if(_skillDefine && _skillDefine.Status == SkillStatus.Running) {
                                if(angle - character.lastSkillCastDegree >= 160 && angle - character.lastSkillCastDegree < 180) {
                                    character.SetAnim(AniState.Move_M180, true);
                                } else if(angle - character.lastSkillCastDegree  >= 180 && angle - character.lastSkillCastDegree < 202.5) { 
                                    character.SetAnim(AniState.Move_90, true);
                                } else if(angle - character.lastSkillCastDegree  >= 135 && angle - character.lastSkillCastDegree < 160) { 
                                    character.SetAnim(AniState.Move_M180, true);
                                } else if(angle - character.lastSkillCastDegree  >= 157.5 && angle - character.lastSkillCastDegree < 180) { 
                                    character.SetAnim(AniState.Move_90, true);
                                } else if(angle - character.lastSkillCastDegree  >= 135 && angle - character.lastSkillCastDegree < 157.5) { 
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree  >= 112.5 && angle - character.lastSkillCastDegree < 135) { 
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree  >= 90 && angle - character.lastSkillCastDegree < 112.5) { 
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree >= 67.5 && angle - character.lastSkillCastDegree < 90) {
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree >= 45 && angle - character.lastSkillCastDegree <= 67.5) {
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree  >= 22.5 && angle - character.lastSkillCastDegree < 45) { 
                                    character.SetAnim(AniState.Move_0, true);
                                } else if(angle - character.lastSkillCastDegree  >= 15 && angle - character.lastSkillCastDegree < 22.5) { 
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree  >= 0 && angle - character.lastSkillCastDegree < 15) { 
                                    character.SetAnim(AniState.Move_0, true);
                                } else if(angle - character.lastSkillCastDegree  >= -15 && angle - character.lastSkillCastDegree < 0) { 
                                    character.SetAnim(AniState.Move_0, true);
                                }else if(angle - character.lastSkillCastDegree  >= -22.5 && angle - character.lastSkillCastDegree < -10) { 
                                    character.SetAnim(AniState.Move_90, true);
                                } else if(angle - character.lastSkillCastDegree  >= -45 && angle - character.lastSkillCastDegree < -22.5) { 
                                    character.SetAnim(AniState.Move_90, true);
                                } else if(angle - character.lastSkillCastDegree >= -67.5 && angle - character.lastSkillCastDegree < -45) {
                                    character.SetAnim(AniState.Move_90, true);
                                }  else if(angle - character.lastSkillCastDegree >= -112.5 && angle - character.lastSkillCastDegree < -67.5) {
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree >= -135 && angle - character.lastSkillCastDegree < -112.5) {
                                    character.SetAnim(AniState.Move_90 , true);
                                } else if(angle - character.lastSkillCastDegree >= -157.5 && angle - character.lastSkillCastDegree < -135) {
                                    character.SetAnim(AniState.Move_M90 , true);
                                } else if(angle - character.lastSkillCastDegree >= -202.5 && angle - character.lastSkillCastDegree < -157.5) {
                                    character.SetAnim(AniState.Move_M180, true);
                                }  else if(angle - character.lastSkillCastDegree >= -225 && angle - character.lastSkillCastDegree < -202.5) {
                                    character.SetAnim(AniState.Move_M180, true);
                                }  else if(angle - character.lastSkillCastDegree >= -247.5 && angle - character.lastSkillCastDegree < -225) {
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree >= -292.5 && angle - character.lastSkillCastDegree < -247.5) {
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree >= -337.5 && angle - character.lastSkillCastDegree < -292.5) {
                                    character.SetAnim(AniState.Move_M90, true);
                                } else if(angle - character.lastSkillCastDegree >= -360 && angle - character.lastSkillCastDegree < -337.5) {
                                    character.SetAnim(AniState.Move_0, true);
                                } 
                            } else {
                                character.SetAnim(AniState.Move, true);
                            }
                            
                            
                            if(inventory)  {inventory.active = true;}
                        }
                        // ---end
                    }
                }

            } else if (frameHandle.opt == OptType.Skill) {  //攻击
                let skillId = frameHandle.optValue1 || 0;
                
                let angle = frameHandle.optValue4 || 0;
                let skill = character.SkillMgr.GetSkillById(skillId);
                if (!skill) {
                    console.error('skill in battle data null, skill id : ', skillId);
                    return;
                }
                let context = new BattleContext(skill, character);
                
                if(skill.Define.SkillInterval) {
                    if(this.skillStartTime == 0) {
                        this.skillStartTime = Date.now();
                    }
                    this.subsequentIndex ++;
                    
                    if(this.subsequentIndex ==3) {
                        this.subsequentIndex = 0;
                    }
                    if(skillId) this.lastSkillId = skillId;
                    
                }

                character.aiHeroSkillMoveTarget.isMoveTargetFlag = false;   //取消ai移动到目标
                //取消回城buff
                if (character.EffectMgr.HasEffect(BuffEffect.HuiCheng)) {   //存在回城buff
                    character.EffectMgr.RemoveEffect(BuffEffect.HuiCheng);
                    if (skill.Define.Type && skill.Define.Type.toString() == SkillType[SkillType.HuiCheng]) {  //回城技能则退出
                        return;
                    }
                }
                //取消ai自动buff
                if (character.EffectMgr.HasEffect(BuffEffect.ZiDong)
                    && BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree) {   //存在ai自动buff
                    character.EffectMgr.RemoveEffect(BuffEffect.ZiDong);
                    if (skill.Define.Type && skill.Define.Type.toString() == SkillType[SkillType.ZiDong]) {  //ai自动技能则退出
                        return;
                    }
                }

                if (skill.CanCast(context) != SkillResult.Ok) {  //效验技能释放能播放
                    // console.warn('skill error can cast result fail, skillResult : ', SkillResult[skill.CanCast(context)], ' skill status : ', SkillStatus[skill.Status]);
                    return;
                }
                //    if(skill.Define.CastTarget.toString() == TargetType[TargetType.RangeTarget]){  //范围目标     
                //    }     
                if (character.teamType2 == TeamType2.Red) {
                    context.dirDegree = angle + 180;
                } else {
                    context.dirDegree = angle - 180 < 0 ? angle + 180 : angle - 180;
                }

                /**
                 * @author vincent
                 * @created_at 04/02/2026
                 * @description More hard coded. This pattern is to replace something like SkillC_90, SkillC_180 as SkillC because it is once performed, it would be replaced as RotateAttack ani like SkillC_90 and so on.
                 */
                var skillStr = skill.Define.SkillAnim;
                if(skillStr && skillStr.includes("SkillC") && skill.Define.SkillAnim.length > 6) {
                    skill.Define.SkillAnim = "SkillC";
                }
                
                console.log("BattleData.OptType.Skill(): skill = ", skill);
                var changeState = character.GetBooleanValue(AniState.ChangeState);
                if(changeState && context.dirDegree) {  
                    console.log("context.dirDegree = ", context.dirDegree, " character.lastSkillRotateAngle =  ", character.lastSkillRotateAngle);
                    if(Math.abs(context.dirDegree - character.lastSkillRotateAngle) >= 140 && Math.abs(context.dirDegree - character.lastSkillRotateAngle) <= 220) {
                        console.log("context.dirDegree.SKillC_180");
                        skill.Define.SkillAnim = "SkillC_180";
                    } else if((Math.abs(context.dirDegree - character.lastSkillRotateAngle) >= 0 && Math.abs(context.dirDegree - character.lastSkillRotateAngle) <= 50)) {
                        skill.Define.SkillAnim = "SkillC_0";
                        console.log("context.dirDegree.SkillC");
                    } else if((Math.abs(context.dirDegree - character.lastSkillRotateAngle) >= 300 && Math.abs(context.dirDegree - character.lastSkillRotateAngle) <= 360)) {
                        skill.Define.SkillAnim = "SkillC_0";
                        console.log("context.dirDegree.SkillC")
                    } else if((Math.abs(context.dirDegree - character.lastSkillRotateAngle) >= 230 && Math.abs(context.dirDegree - character.lastSkillRotateAngle) <= 300) && context.dirDegree > character.lastSkillRotateAngle) {
                        skill.Define.SkillAnim = "SkillC_M90";
                        console.log("context.dirDegreeSkillC_90")
                    } else if((Math.abs(context.dirDegree - character.lastSkillRotateAngle) >= 230 && Math.abs(context.dirDegree - character.lastSkillRotateAngle) <= 300) && context.dirDegree < character.lastSkillRotateAngle) {
                        skill.Define.SkillAnim = "SkillC_90";
                        console.log("context.dirDegreeSkillC_90")
                    } else if((Math.abs(context.dirDegree - character.lastSkillRotateAngle) >= 50 && Math.abs(context.dirDegree - character.lastSkillRotateAngle) <= 120) && context.dirDegree > character.lastSkillRotateAngle) {
                         skill.Define.SkillAnim = "SkillC_90";
                         console.log("contexnt.dirDegreeSkillC_90")
                    } else if((Math.abs(context.dirDegree - character.lastSkillRotateAngle) >= 50 && Math.abs(context.dirDegree - character.lastSkillRotateAngle) <= 120) && context.dirDegree < character.lastSkillRotateAngle) {
                         skill.Define.SkillAnim = "SkillC_M90";
                         console.log("contexnt.dirDegreeSkillC_90")
                    } else {
                        console.log("context.direDegreeSkill_M90");
                        skill.Define.SkillAnim = "SkillC_M90";
                    }
                }

                //=================================end============================

                context.dirDegree = BattleGlobal.AngleRangeHandle(Math.round(context.dirDegree));

                // console.warn('非范围目标 CastTarget='+(skill.Define.CastTarget.toString())+'，angle='+angle+'，dirDegree='+(context.dirDegree)+'，character angle='+character.logicRotation.y)
                if (skill.Define.CastTarget.toString() == TargetType[TargetType.SelectedRange]) {  //选择范围
                    context.logicPositionX = frameHandle.optValue2 || 0;
                    context.logicPositionZ = frameHandle.optValue3 || 0;
                } else if (skill.Define.CastTarget.toString() == TargetType[TargetType.Des]) {  //Targeted type
                    if (frameHandle.optValue2 && frameHandle.optValue3) {  //No target, move to specified position
                        context.logicPositionX = frameHandle.optValue2 || 0;
                        context.logicPositionZ = frameHandle.optValue3 || 0;
                    } else { //存在目标
                        context.Target = CreatureManager.Instance.GetCreature(frameHandle.optValue2);
                    }
                } else if(skill.Define.CastTarget.toString() == TargetType[TargetType.FriendlyHero]) {
                    context.Target = CreatureManager.Instance.GetCreature(frameHandle.optValue2);
                }
                // console.warn('???攻击服务器确认 skillId=' + skillId + '，angle=' + angle + '，dirDegree=' + context.dirDegree
                //     + '，positionX=' + context.logicPositionX + '，positionZ=' + context.logicPositionZ)

                let isMoveTargetFlag = character.aiHeroSkillMoveTarget.SearchRangeTarget(context, skill);
                if(!isMoveTargetFlag){
                    if(this.skillStartTime) {
                        console.log('skill error  - skill casted by skill start time: ');
                        character.CastSkill(context, skill, this.subsequentIndex);
                    } else {
                        if (!context.Target) {  // if it is case 2
                            console.log('skill error  - context.Target is null');

                            if (skill.Define.isNoTargetCast){
                                character.CastSkill(context, skill);
                            } else {
                                console.log('skill error  - isNoTargetCast in skill define is false  do not cast skill');

                            }
                        } else {    // if it is case 1
                            console.log('skill error  -  has target cast skill');

                            character.CastSkill(context, skill);
                        }
                    }
                }         
                // console.log('SearchRangeTarget isMoveTargetFlag='+isMoveTargetFlag)   
            } else if (frameHandle.opt == OptType.SkillRocker) {
                let bulletNode = character.controlBullet;
                if (!bulletNode) {
                    console.error('controlskill error - bullet is null in battledata DoHandlerFrameHandle function');
                    return;
                }
                //console.log('controlskill error - angle error - optvalue2 :  ', frameHandle.optValue2);
                let changeDirDegree = BattleGlobal.AngleRangeHandle(frameHandle.optValue2 + 180);
                let currentDegree = bulletNode.getComponent(EffectController).bullet.dirDegree;
                let degreeDiff = changeDirDegree - currentDegree;
                if (degreeDiff > 180) {
                    degreeDiff -= 360;
                } else if (degreeDiff < -180) {
                    degreeDiff += 360;
                }
                degreeDiff = Math.floor(degreeDiff / 30);
                // let degreeDiff = Math.floor((changeDirDegree - currentDegree) / 10);
                // if (Math.abs(degreeDiff) >= 180) {
                //     degreeDiff -= 180;
                // }
                //console.log('controlskill error - changeDirDegree :  ', changeDirDegree, ' currentDegree : ', currentDegree, ' degreeDiff : ', degreeDiff);

                // if (degreeDiff > 90 && degreeDiff < 270) {
                //     return;
                // } else {
                //     if (degreeDiff < 90) {
                //         degreeDiff = degreeDiff / 30;
                //     } else {
                //         degreeDiff = (degreeDiff - 360) / 30;
                //     }
                // }
                currentDegree += degreeDiff;
                if (Math.abs(currentDegree - bulletNode.getComponent(EffectController).bullet.dirDegreeBeforeControl) > BattleGlobal.bulletDegreeControlMaxRange) {
                    return;
                }
                bulletNode.getComponent(EffectController).bullet.dirDegree = BattleGlobal.AngleRangeHandle(currentDegree)
                //console.log('controlskill error - angle diff :  ', character.controlBullet.getComponent(EffectController).bullet.dirDegree);
            } else if (frameHandle.opt == OptType.SportsItem) {  //使用竞技道具
                let itemId = frameHandle.optValue1 || 0;
                character.UseSportsItem(itemId);
            } else if (frameHandle.opt == OptType.ShedBlood) {  //掉血测试
                console.log('===AAAA=================')
                let lv = frameHandle.optValue1 || 0;
                character.attributes.SetHp(lv);
            } else if (frameHandle.opt == OptType.ResuRenTou) {  //复活人头
                character.resuFlag = true;
            } else if (frameHandle.opt == OptType.handGameOver) {  //手动结束
                let userId = frameHandle.optValue1; //结束用户id
                let team =  frameHandle.optValue2; //胜利队伍
                character.reqToOutRoom = character.reqToOutRoom ? false : true;
                // [DESYNC-TEST] In 3v3 with bots, isAllTeamMemberGiveUp can
                // never return true: the real player's bot teammates never
                // press Back, so their reqToOutRoom stays false forever and
                // peer clients (Tab B) get stuck running the match while the
                // back-presser's tab (Tab A) ends via its local shortcut in
                // UIBattle.OnClickBack(). The lockstep replay of this opt is
                // deterministic across all clients at the same frame, so
                // calling GameOver unconditionally here mirrors Tab A's
                // shortcut and ends the match on every client in lockstep.
                console.log('========handGameOver opt replayed, userId={}, winningTeam={}', userId, team);
                BattleGlobal.GameOver(team == TeamType2.Blue);
            }else if (frameHandle.opt == OptType.CancelSkill) {  //取消释放技能
                let skillId = frameHandle.optValue1 || 0;
                let skill = character.SkillMgr.GetSkillById(skillId);
                skill.CancelCastSkill();
            }else if (frameHandle.opt == OptType.LjResu) {  //立即复活
                // console.log('立即复活  =======')
                if(character.user && character.user.id == User.Instance.user.id){  //是自己 
                    if(character.resuCoinCount < 1){
                        TipsManager.Instance.showTips("AAAA AAAA.");
                        return;
                    }
                    character.resuCoinCount--;
                    TipsManager.Instance.showTips("AA AAAAAAA.");
                }else{
                    if(character.resuCoinCount < 1){
                        return;
                    }
                    character.resuCoinCount--;
                }
                character.resuCoinUseCount++;
                character.ResuCharacterHandle();
            } else if (frameHandle.opt == OptType.LvUp) {
                character.LevelMgr.lvUpHandle(frameHandle.optValue1);
                // console.log('leveling  AA AA, AA AA : ', character.LevelMgr.lvUpHandle);
            } else if (frameHandle.opt == OptType.SkillLvUp) {
                character.SkillMgr.SkillLvUp(frameHandle.optValue1);
            } else if (frameHandle.opt == OptType.BuyItem) {
                console.log('buy item framhandles, username : ', character.user.nickname, '  id : ', frameHandle.optValue1);
                character.ItemMgr.addItem(frameHandle.optValue1);
            } else if (frameHandle.opt == OptType.SellItem) {
                character.ItemMgr.sellItem(frameHandle.optValue1);
            }
         /*else if(frameHandle.opt == OptType.Up){  //摇杆、键盘抬起
            console.log('BattleData Up')
            character.SetAnim(AniState.Idle, true);
         }*/ else {
                // if (isMove) {
                //     console.log('用户id：' + character.user.id + '，停止动画，是否预表现=' + isPrediction)
                //     character.SetAnim(AniState.Idle, true);
                // }
            }
        }
    }


    /**
     * 重置帧操作数据
     */
    private static ResetFrameHandleData() {
        this.frameHandle.opt = OptType.None;
        this.frameHandle.optValue1 = undefined;
        this.frameHandle.optValue2 = undefined;
        this.frameHandle.optValue3 = undefined;
        this.frameHandle.optValue4 = undefined;
        this.frameHandle.optValue5 = undefined;
    }

    /**
     * 获取帧数据
     * @param frameId 
     */
    public static getFrameData(frameId: number): { [k: number]: proto.BattleMessage.IUserFrameHandle } {
        let userFrameHandleMap = BattleData.allFrameHandles.get(frameId);
        return userFrameHandleMap;
    }

  /**
   * 缓存帧数据
   * @param frameId 
   */
  public static async cacheFrame(frameId:number){
    if (!this.isExecutenNewFrame()) {  //没有执行到最新的帧
      return;
    }
    if (BattleGlobal.battleMode == BattleMode.Battle) {
      if (frameId % 30 == 0) {  //2秒缓存1次
        try{
          let data = JSON.stringify(BattleData.allFrameHandles);
          console.log("===cacheFrame===" + data.length);
          LocalStorageUtil.SetItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id, data);
        }catch(err){
        }
      }
    }
  }

  /**
   * 缓存状态数据
   * @param frameId 
   */
  public static cacheStateDate(frameId:number){
    if (!this.isExecutenNewFrame()) {  //没有执行到最新的帧
        return;
    }
    StateHandleManager.Instance.recordAllState(frameId);
  }

  /**
   * 效验是否执行到最新帧
   * @returns 
   */
  public static isExecutenNewFrame():boolean{
    //最新帧和已经处理帧的差
    let cha = this.newFrameId - this.handleFrameId;
    if (cha > 10) {  //没有执行到最新的帧
        return false;
    }
    return true;
  }

  public static isAllTeamMemberGiveUp(teamType : any) {
    let characterList = CharacterManager.Instance.characterList;
    for (let i = 0; i < characterList.length; i++) {
        let character = characterList[i];
        if (!character) continue;
        if (character.teamType2 == teamType) {
            if (!character.reqToOutRoom) {
                return false;
            }
        }
    }
    return true;
  }

}