import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import proto from '../../Proto/proto.js';
import { LogUtil } from "../Log/LogUtil";
import { UserService } from "../Services/UserService";
import { MathUtil } from "../Utils/MathUtil";
import { ChatManager } from "./ChatManager";
import { FollowService } from "../Services/FollowService";
import { Constant } from "db://assets/Scripts/Utils/Constant";
import { TipsManager } from "../UI/TipsManager";

export class FollowManager {
    public static Instance: FollowManager = new FollowManager();

    public follows = null as unknown as Array<proto.Message.NUser>;
    public tuiJianFollows = null as unknown as Array<proto.Message.NUser>;
    public roomFollows = null as unknown as Array<proto.Message.NUser>;
    //
    public followRequests = null as unknown as Array<proto.Message.NUser>;
    public followUserId: number = 0;  // User id for follow/unfollow
    public isFollow: boolean = false;  // Whether following
    public isOpenFollowUI: boolean = false; // Whether the follow UI is open

    public Init() {
        EventManager.Instance.addListener(EventType.OnFollowList, this.OnFollowList, this)
        EventManager.Instance.addListener(EventType.OnUserStatusChange_UI, this.OnUserStatusChange_UI, this);
        EventManager.Instance.addListener(EventType.OnFollowAcceptRes, this.OnFollowAcceptRes, this);
        EventManager.Instance.addListener(EventType.OnFollowListRes_UI, this.OnFollowListRes_UI, this);
    }

    /**
     * Response for my follow list
     */
    private OnFollowList(param: any): void {
        let response = param[0] as proto.Message.FollowListResponse;
        LogUtil.log("====OnFollowList:", param);
        if (response.type == 1 || response.type == 4) {
            this.roomFollows = response.follows as unknown as Array<proto.Message.NUser>;
            this.follows = response.follows as unknown as Array<proto.Message.NUser>; // Added by kky1106
        } else if (response.type == 3 || response.type == 2) {
            this.tuiJianFollows = response.follows as unknown as Array<proto.Message.NUser>;
        } else if( response.type == 5 ) {
            this.followRequests = response.follows as unknown as Array<proto.Message.NUser>;
        } else {
            this.follows = response.follows as unknown as Array<proto.Message.NUser>;
            this.follows = this.follows.sort(MathUtil.sortBy('userStatus', false)).sort(MathUtil.sortBy('status', false));  // Status descending 
            // Initialize private chat player list
            if (this.followUserId == 0) {
                ChatManager.Instance.InitPrivateUserList();
            }
        }
        EventManager.Instance.dispatch(EventType.FollowListRefreshUI);
    }

    /**
     * Request to follow
     * @param userId 
     * @param isFollow 
     */
    public SendFollow(userId: number, isFollow: boolean) {
        this.followUserId = userId;
        this.isFollow = isFollow;
        UserService.Instance.SendFollow(userId, isFollow);
    }

    /**
     * User status change response
     */
    private OnUserStatusChange_UI(param: any) {

        let response = param[0] as proto.Message.UserStatusChangeResponse;
        LogUtil.log("user status change : {}", response);
        // Update data
        if (this.follows) {
            for (let i = 0; i < this.follows.length; i++) {
                let user = this.follows[i] as proto.Message.NUser;
                for (let j = 0; j < response.userStatusChanges.length; j++) {
                    let userStatusChange = response.userStatusChanges[j];
                    if (user.id == userStatusChange.userId) {
                        user.status = userStatusChange.status;
                        user.userStatus = userStatusChange.userStatus;
                        user.roomId = userStatusChange?.roomId;
                        user.roomTypeId = userStatusChange?.roomTypeId;
                    }
                }
            }
            // Maintain private chat player status
            let chatUserVoList = ChatManager.Instance.chatUserVoList;
            for (let i = 0; i < chatUserVoList.length; i++) {
                let chatUserVo = chatUserVoList[i];
                for (let j = 0; j < response.userStatusChanges.length; j++) {
                    let userStatusChange = response.userStatusChanges[j];
                    if (chatUserVo.userId == userStatusChange.userId) {
                        chatUserVo.status = userStatusChange.status ? 0 : 1;
                    }
                }
            }
            EventManager.Instance.dispatch(EventType.OnPrivateUserStatusChange);
            this.follows = this.follows.sort(MathUtil.sortBy('userStatus', false)).sort(MathUtil.sortBy('status', false));  // Status descending 
        }
        if (this.tuiJianFollows) {
            for (let i = 0; i < this.tuiJianFollows.length; i++) {
                let user = this.tuiJianFollows[i] as proto.Message.NUser;
                for (let j = 0; j < response.userStatusChanges.length; j++) {
                    let userStatusChange = response.userStatusChanges[j];
                    if (user.id == userStatusChange.userId) {
                        user.status = userStatusChange.status;
                        user.userStatus = userStatusChange.userStatus;
                    }
                }
            }
        }
        if (this.roomFollows) {
            for (let i = 0; i < this.roomFollows.length; i++) {
                let user = this.roomFollows[i] as proto.Message.NUser;
                for (let j = 0; j < response.userStatusChanges.length; j++) {
                    let userStatusChange = response.userStatusChanges[j];
                    if (user.id == userStatusChange.userId) {
                        user.status = userStatusChange.status;
                        user.userStatus = userStatusChange.userStatus;
                        user.roomId = userStatusChange?.roomId;
                        user.roomTypeId = userStatusChange?.roomTypeId;
                    }
                }
            }
        }

        EventManager.Instance.dispatch(EventType.FollowListRefreshUI);

    }

    public OnFollowListRes_UI( param: any ) {
        this.follows = this.follows.filter(( follow )=> {
            return follow.username !== param[0].user.username;
        });
        EventManager.Instance.dispatch(EventType.FollowListRefreshUI);
    }



    public OnUserFollowChange(followUser: proto.Message.NUser) {

        if (this.followUserId != followUser.id) {
            return;
        }

        //console.log("===OnUserFollowChange===" + this.isFollow);
        if (this.isFollow) {
            this.follows.push(followUser);
        } else {
            let removeIndex = -1;
            for (let i = 0; i < this.follows.length; i++) {
                let user = this.follows[i] as proto.Message.NUser;
                if (user.id == this.followUserId) {
                    removeIndex = i;
                    break;
                }
            }
            this.follows.splice(removeIndex, 1);
        }
        // Maintain private chat player status
        let chatUserVoList = ChatManager.Instance.chatUserVoList;
        for (let i = 0; i < chatUserVoList.length; i++) {
            let chatUserVo = chatUserVoList[i];
            if (chatUserVo.userId == this.followUserId) {
                chatUserVo.status = this.getUserStatus(this.followUserId);
            }
        }
        //console.log('OnUserFollowChange followUserId, isFollow', this.followUserId, this.isFollow);
        this.follows = this.follows.sort(MathUtil.sortBy('userStatus', false)).sort(MathUtil.sortBy('status', false));  // Status descending 
        EventManager.Instance.dispatch(EventType.FollowListRefreshUI);
        EventManager.Instance.dispatch(EventType.OnPrivateUserStatusChange);
    }

    /**
     * Check player status
     * @param userId 
     * @returns true online, 0 false offline, 1 mutually unfollowed, 2
     */
    public getUserStatus(userId: number): number {
        for (let i = 0; i < this.follows.length; i++) {
            let user = this.follows[i] as proto.Message.NUser;
            if (user.id == userId) {
                return user.status ? 0 : 1;
            }
        }
        return 2;
    }



    // Refresh the page reducing the accepted quest user from the dump
    public OnFollowAcceptRes(param: any) {
        let response = param[0];

        // remove the user from the request stack list no regarding to the yes/no
        this.followRequests = this.followRequests.filter((item)=> {
            return item.username !== param[0]['fromUser'].username;
        });

        if( response.result == Constant.Result.Success ) {
            TipsManager.Instance.showTips(response.errormsg);
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }

        EventManager.Instance.dispatch(EventType.FollowListRefreshUI);
    }

}