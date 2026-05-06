import { LogUtil } from "../Log/LogUtil";
import proto from '../../Proto/proto.js';
import { NetClient } from "../Network/NetClient";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { SocketConst } from "../Network/SocketConst";
import { User } from "../Models/User";
import { director } from "cc";
import { ItemManager } from "../Managers/ItemManager";
import { Util } from "../Utils/Util";
import { UIShowItem } from "../UI/UIShowItem";
import { Constant } from "../../../Scripts/Utils/Constant";

export class StatusService {
    public static Instance: StatusService = new StatusService();

    public Init() {
        EventManager.Instance.addListener(EventType.OnStatusNotify, this.OnStatusNotify, this)
    }


    private OnStatusNotify(param: any): void {
        let response = param[0] as proto.Message.StatusNotify;
        for (let i = 0; i < response.status.length; i++) {
            let status = response.status[i] as proto.Message.NStatus;
            this.Notify(status);
        }
    }

    private async Notify(status: proto.Message.NStatus): Promise<void> {
        console.info("StatusNotify:[{0}][{1}]{2}:{3}", status.type, status.action, status.id, status.value);
        if (status.type == Constant.StatusType.COIN) {  //金币变更
            User.Instance.UpdateCoin(status.value);
        } else if (status.type == Constant.StatusType.DIAMOND) {
            User.Instance.UpdateDiamond(status.value);
        } else if (status.type == Constant.StatusType.ITEM) {  //道具变更  
            if (status.action == Constant.StatusAction.ADD) {  //加道具
                ItemManager.Instance.AddItem(status.id, Number(status.value));
            } else if (status.action == Constant.StatusAction.DELETE) {  //删道具
                ItemManager.Instance.RemoveItem(status.id, Number(status.value));
            } else if (status.action == Constant.StatusAction.UPDATE) {  //更新道具
                ItemManager.Instance.UpdateBagItemCount(status.id, Number(status.value));
            }
            EventManager.Instance.dispatch(EventType.OnBagHandle_UI, null);

        } else if (status.type == Constant.StatusType.BATTLE_EXP) {  //经验更新
            User.Instance.UpdateBattleExp(status.value);

        } else if (status.type == Constant.StatusType.BATTLE_LV) {  //等级升级
            User.Instance.UpdateBattleLv(status.value);

        } else if (status.type == Constant.StatusType.BATTLE_LV_UP_EXP) {  //升级经验更新
            User.Instance.UpdateBattleLvUpExp(status.value);

        } else if (status.type == Constant.StatusType.ResuCoinUseCount) {  //今日复活币使用次数更新
            User.Instance.UpdateResuCoinUseCount(status.value);
        } else if (status.type == Constant.StatusType.TiLiUseCount) {  //今日体力使用次数更新
            User.Instance.UpdateTiLiUseCount(status.value);
        } else if (status.type == Constant.StatusType.DoubleRewardUseCount) {  //今日双倍获取战斗奖励使用次数
            User.Instance.UpdateDoubleRewardUseCount(status.value);
        } else if (status.type == Constant.StatusType.TiLi) {  //体力更新
            User.Instance.UpdateTiLi(status.value);
        } else if (status.type == Constant.StatusType.CHARACTER_EXP) {
            User.Instance.UpdateCharacterExp(status.value);
        } else if (status.type == Constant.StatusType.CHARACTER_LV) {
            User.Instance.UpdateCharacterLv(status.value);
        } else if (status.type == Constant.StatusType.CHARACTER_LV_UP_EXP) {
            User.Instance.UpdateCharacterLvUpExp(status.value);
        } 

        
    }


}