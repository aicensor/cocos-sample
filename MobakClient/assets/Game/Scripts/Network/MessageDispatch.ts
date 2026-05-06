import { EventManager } from '../UI/Common/Event/EventManager';
import { EventType } from '../UI/Common/Event/EventType';
import { BattleManager } from '../UI/Battle/Managers/BattleManager';
import { BattleData } from '../UI/Battle/Utils/BattleData';
import { LogUtil } from '../Log/LogUtil';
import { UIManager } from '../../../Scripts/UI/Common/UIManager';
import { EventKeyboard } from 'cc';

/**
 * 消息分发器
 */
export class MessageDispatch {

    public static Dispatch(message: any): void {
        
        //战斗服
        let isBattleServer: boolean = false;
        if (message.repairFrameRes) {
            console.log("repairFrameRes", message.repairFrameRes);
            if (BattleManager.Instance && BattleManager.Instance.isAddListener) {
                BattleData.OnRepairFrame(message.repairFrameRes);
            }
            isBattleServer = true;
        }
        if (message.frameHandleRes) {
            // console.log("frameHandleRes", message.frameHandleRes);
            if (BattleManager.Instance && BattleManager.Instance.isAddListener) {
                BattleData.OnFrameHandle(message.frameHandleRes);
            }
            isBattleServer = true;
        }
        if (message.percentForwardRes) {
            // console.log('message.percentForwardRes='+message.percentForwardRes)
            EventManager.Instance.dispatch(EventType.OnPercentForward, message.percentForwardRes);
            isBattleServer = true;
        }
        if (message.liveFrameRes) {
            console.log("liveFrameRes", message.liveFrameRes);
            if (BattleManager.Instance && BattleManager.Instance.isAddListener) {
                BattleData.OnLiveFrame(message.liveFrameRes);
            }
            isBattleServer = true;
        }

        if (message.startBattleRes) {
            console.log("startBattleRes", message.startBattleRes);
            if (BattleManager.Instance && BattleManager.Instance.isAddListener) {
                BattleManager.Instance.OnStartBattle();
            }
            isBattleServer = true;
        }

        if (message.authenticationFailRes) {
            console.log("authenticationFailRes", message.startBattleRes);
            EventManager.Instance.dispatch(EventType.OnAuthenticationFailRes, message.authenticationFailRes);
            isBattleServer = true;
        }

        if (message.chatRes2) {
            EventManager.Instance.dispatch(EventType.OnChatRes2, message.chatRes2);
            isBattleServer = true;
        }

        if (message.outLiveRes2) {
            EventManager.Instance.dispatch(EventType.OnOutLiveRes2, message.outLiveRes2);
            isBattleServer = true;
        }

        if (message.teamInfoLookRes2) {
            EventManager.Instance.dispatch(EventType.OnTeamInfoLookRes2, message.teamInfoLookRes2);
            isBattleServer = true;
        }

        if (message.userInfoRes) {
            EventManager.Instance.dispatch(EventType.OnUserInfoRes, message.userInfoRes);
            isBattleServer = true;
        }

        if(message.heartBeatRes2){
            EventManager.Instance.dispatch(EventType.OnHeartBeatRes2, message.heartBeatRes2);
            isBattleServer = true;
        }

        if (isBattleServer) {
            return;
        }
        //大厅服
        if (message.userRegister) {
            EventManager.Instance.dispatch(EventType.OnUserRegister, message.userRegister);
        }
        if (message.userLogin) {
            EventManager.Instance.dispatch(EventType.OnUserLogin, message.userLogin);
        }
        if (message.unLockRes) {
            EventManager.Instance.dispatch(EventType.OnUnLock, message.unLockRes);
        }
        if (message.statusNotify) {
            EventManager.Instance.dispatch(EventType.OnStatusNotify, message.statusNotify);
        }
        if (message.characterDetail) {
            EventManager.Instance.dispatch(EventType.OnCharacterDetail, message.characterDetail);
        }
        if (message.switchCharacterRes) {
            EventManager.Instance.dispatch(EventType.OnSwitchCharacter, message.switchCharacterRes);
        }
        if (message.attrPromote) {
            EventManager.Instance.dispatch(EventType.OnAttrPromoteInfo, message.attrPromote);
        }
        if (message.bagHandleRes) {
            EventManager.Instance.dispatch(EventType.OnBagHandle, message.bagHandleRes);
        }
        if (message.itemBuy) {
            EventManager.Instance.dispatch(EventType.OnItemBuy, message.itemBuy);
        }
        if (message.rankInfoRes) {
            EventManager.Instance.dispatch(EventType.OnGetRankInfo, message.rankInfoRes);
        }
        if (message.followRes) {
            EventManager.Instance.dispatch(EventType.OnFollowRes, message.followRes);
        }
        if (message.userStatusChangeRes) {
            EventManager.Instance.dispatch(EventType.OnUserStatusChange, message.userStatusChangeRes);
        }
        if (message.queryTranRes) {
            EventManager.Instance.dispatch(EventType.OnQueryTran, message.queryTranRes);
        }
        if (message.buyTranRes) {
            EventManager.Instance.dispatch(EventType.OnBuyTran, message.buyTranRes);
        }
        if (message.heartBeatRes) {
            EventManager.Instance.dispatch(EventType.OnHeartBeat, message.heartBeatRes);
        }
        if (message.offerPriceRes) {
            EventManager.Instance.dispatch(EventType.OnOfferPrice, message.offerPriceRes);
        }
        if (message.auctionRes) {
            EventManager.Instance.dispatch(EventType.OnAuction, message.auctionRes);
        }
        if (message.getAuctionListRes) {
            EventManager.Instance.dispatch(EventType.OnGetAuctionList, message.getAuctionListRes);
        }
        if (message.tipsRes) {
            EventManager.Instance.dispatch(EventType.OnTips, message.tipsRes);
        }
        if (message.myRoomRes) {
            EventManager.Instance.dispatch(EventType.OnMyRoom, message.myRoomRes);
        }
        if (message.inviteRes) {
            EventManager.Instance.dispatch(EventType.OnInviteResponse, message.inviteRes);
        }
        
        if (message.inviteReq) {
            EventManager.Instance.dispatch(EventType.OnInviteRequest, message.inviteReq);
        }
        if (message.kickOutRes) {
            EventManager.Instance.dispatch(EventType.OnKickOut, message.kickOutRes);
        }
        if (message.roomStartGameRes) {
            EventManager.Instance.dispatch(EventType.OnRoomStartGame, message.roomStartGameRes);
        }
        if (message.nickNameSearchRes) {
            EventManager.Instance.dispatch(EventType.OnNickNameSearch, message.nickNameSearchRes);
        }
        if (message.addRoomReq) {
            EventManager.Instance.dispatch(EventType.OnAddRoomRequest, message.addRoomReq);
        }
        if (message.addRoomRes) {
            EventManager.Instance.dispatch(EventType.OnAddRoomResponse, message.addRoomRes);
        }
        if (message.outRoomRes) {
            EventManager.Instance.dispatch(EventType.OnOutRoom, message.outRoomRes);
        }
        if (message.followListRes) {
            EventManager.Instance.dispatch(EventType.OnFollowList, message.followListRes);
        }
        if (message.chatRes) {
            EventManager.Instance.dispatch(EventType.OnChat, message.chatRes);
        }
        if (message.userStatusQueryRes) {
            EventManager.Instance.dispatch(EventType.OnUserStatusQuery, message.userStatusQueryRes);
        }
        if (message.startMatchRes) {
            EventManager.Instance.dispatch(EventType.OnStartMatch, message.startMatchRes);
        }
        if (message.matchRes) {
            EventManager.Instance.dispatch(EventType.OnMatchResponse, message.matchRes);
        }
        if (message.addLiveRes) {
            EventManager.Instance.dispatch(EventType.OnAddLiveResponse, message.addLiveRes);
        }
        if (message.validateOpenRoomRes) {
            EventManager.Instance.dispatch(EventType.OnValidateOpenRoom, message.validateOpenRoomRes);
        }
        if (message.teamInfoLookRes) {
            EventManager.Instance.dispatch(EventType.OnTeamInfoLook, message.teamInfoLookRes);
        }
        if (message.cancelMatchRes) {
            EventManager.Instance.dispatch(EventType.OnCancelMatchResponse, message.cancelMatchRes);
        }
        if (message.updateNickName) {
            EventManager.Instance.dispatch(EventType.OnUpdateNickName, message.updateNickName);
        }
        if (message.rewardCoinResponse) {            
            EventManager.Instance.dispatch(EventType.OnRewardCoin, message.rewardCoinResponse);
        }
        if (message.signInResponse) {
            EventManager.Instance.dispatch(EventType.OnSignIn, message.signInResponse);
        }
        if (message.queryHistoryRecordListRes) {
            EventManager.Instance.dispatch(EventType.OnQueryHistoryRecordList, message.queryHistoryRecordListRes);
        }
        if (message.queryHistoryRecordDetailRes) {
            EventManager.Instance.dispatch(EventType.OnQueryHistoryRecordDetail, message.queryHistoryRecordDetailRes);
        }
        if (message.drawResponse) {
            EventManager.Instance.dispatch(EventType.OnDrawResponse, message.drawResponse);
        }
        if (message.tiLiResuCoinGetRes) {
            EventManager.Instance.dispatch(EventType.OnTiLiResuCoinGet, message.tiLiResuCoinGetRes);
        }
        if (message.dataOperateRes) {
            EventManager.Instance.dispatch(EventType.OnDataOperateRes, message.dataOperateRes);
        }
        if (message.getTaskInfoRes) {
            EventManager.Instance.dispatch(EventType.OnGetTaskInfoRes, message.getTaskInfoRes);
        }
        if (message.dailyTaskRewardRes) {
            EventManager.Instance.dispatch(EventType.OnRewardTaskBoxRes, message.dailyTaskRewardRes);
        }
        if (message.getPossibleUserNameRes) {
            EventManager.Instance.dispatch(EventType.OnGetPossibleUserNameRes, message.getPossibleUserNameRes);
        }
        if (message.readyFlagChangeRes) {
            EventManager.Instance.dispatch(EventType.OnReadyStatusChangedRes, message.readyFlagChangeRes);
        }
        if (message.notificationRes) {
            EventManager.Instance.dispatch(EventType.OnNotificationRes, message.notificationRes);
        }

        // Added by kky1106
        if(message.commentRes) {
            EventManager.Instance.dispatch(EventType.OnSuggestionAnswer, message.commentRes);
        }

        if(message.avatarInfoRes) {
            EventManager.Instance.dispatch(EventType.OnAvatarInfoRes, message.avatarInfoRes);
        }

        if(message.nicknameInfoRes) {
            EventManager.Instance.dispatch(EventType.OnNickInfoRes, message.nicknameInfoRes);
        }

        if(message.buyAvatarRes) {
            EventManager.Instance.dispatch(EventType.OnBuyAvatarRes, message.buyAvatarRes);
        }

        if(message.buyNicknameRes) {
            EventManager.Instance.dispatch(EventType.OnBuyNickRes, message.buyNicknameRes);
        }

        if(message.switchNicknameAvatarRes){            
            EventManager.Instance.dispatch(EventType.OnSwitchAvatarAndNick, message.switchNicknameAvatarRes);
        }

        if(message.characterAttrRes){
            EventManager.Instance.dispatch(EventType.OnCharacterAttrRes, message.characterAttrRes);
        }

        if(message.buyDiamondRes){
            EventManager.Instance.dispatch(EventType.OnBuyDiamondRes, message.buyDiamondRes);
        }

        if(message.buyCoinRes){
            EventManager.Instance.dispatch(EventType.OnBuyCoinRes, message.buyCoinRes);
        }

        if(message.cntRes){
            EventManager.Instance.dispatch(EventType.OnCntRes, message.cntRes);
        }

        if(message.liveRoomInfoRes){
            EventManager.Instance.dispatch(EventType.OnLiveRoomInfoRes, message.liveRoomInfoRes);
        }

        if(message.receiveRankRewardRes){
            EventManager.Instance.dispatch(EventType.OnRankRewardRes, message.receiveRankRewardRes);
        }

        if(message.startSelectCharacterRes){
            EventManager.Instance.dispatch(EventType.OnStartSelectCharacterRes, message.startSelectCharacterRes);
        }

        if(message.selectCharacterRes){
            EventManager.Instance.dispatch(EventType.OnSelectCharacterRes, message.selectCharacterRes);
        }

        if(message.waitRoomCntRes){
            EventManager.Instance.dispatch(EventType.OnWaitRoomCntRes, message.waitRoomCntRes);
        }

        if(message.overBattleLimitTimeRes) {
            EventManager.Instance.dispatch(EventType.OnOverBattleLimitTimeRes, message.overBattleLimitTimeRes);
        }

        if (message.followReqRes) {
            EventManager.Instance.dispatch(EventType.OnFollowReqRes, message.followReqRes);
        }

        if (message.followAcceptRes) {
            EventManager.Instance.dispatch(EventType.OnFollowAcceptRes, message.followAcceptRes);
        }

        if( message.gameOver2Res ) {
            EventManager.Instance.dispatch(EventType.OnGameOver2Res, message.gameOver2Res);
        }

        if( message.userStatusProgressRes ) {
            EventManager.Instance.dispatch(EventType.OnUserStatusProgressRes, message.userStatusProgressRes);
        }

        if ( message.forceGameOverRes ) {
            EventManager.Instance.dispatch(EventType.OnForceGameOverRes, message.forceGameOverRes);
        }
        // --end
    }
}