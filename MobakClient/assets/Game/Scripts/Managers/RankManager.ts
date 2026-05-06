import { UserService } from "../Services/UserService";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import proto from "../../Proto/proto.js";
import { Constant } from "../../../Scripts/Utils/Constant";

export class RankManager {
    public static Instance: RankManager = new RankManager();

    public activeRankResponse: proto.Message.GetRankInfoResponse = null;
    public powerRankResponse: proto.Message.GetRankInfoResponse = null;
    public pvpRecordRankResponse: proto.Message.GetRankInfoResponse = null;
    private rankTimer = null;


    public Init() {
        let this_ = this;
        this.rankTimer = setInterval(function () {
            if (this_.activeRankResponse) {
                this_.activeRankResponse = null;
            }
        }, 120000)
    }



    /**
     * 获取排行数据
     */
    public getRankData(rankType: number, playMode: number = 0): proto.Message.GetRankInfoResponse {
        let response = null
        UserService.Instance.SendGetRankInfo(rankType, playMode);
        // switch (rankType) {
        //     case Constant.RankType.Active:
        //         if (!this.activeRankResponse) {
                    
        //             return response;
        //         }
        //         response = this.activeRankResponse;
        //         break;
        //     case Constant.RankType.Power:
        //         if (!this.powerRankResponse) {
        //             UserService.Instance.SendGetRankInfo(rankType, playMode);
        //             return response;
        //         }
        //         response = this.powerRankResponse;
        //         break;
        //     case Constant.RankType.PvPRecord:
        //         if (!this.pvpRecordRankResponse) {
        //             UserService.Instance.SendGetRankInfo(rankType, playMode);
        //             return response;
        //         }
        //         response = this.pvpRecordRankResponse;
        //         break;
        //     default:
        //         break;
        // }
        // return response;
    }

    /**
     * 排行榜响应
     */
    public OnGetRankInfoRes(param: any) {
        let response = param[0] as proto.Message.GetRankInfoResponse;
        //console.log('排行榜响应:', response)
        // if (response.rankType == Constant.RankType.Active) {
        //     this.activeRankResponse = response;
        // } else if (response.rankType == Constant.RankType.Power) {
        //     this.powerRankResponse = response;
        // } else {
        //     this.pvpRecordRankResponse = response;
        // }
        EventManager.Instance.dispatch(EventType.RankInfoRefreshUI, param[0]);
    }
}