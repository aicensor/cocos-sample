import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Button, Input, ImageAsset, assetManager, Color, debugID } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import proto from '../../../Proto/proto.js';
import { EventManager } from "../Common/Event/EventManager";
import { ListView } from "../Common/ListView/ListView";
import { DataManager } from "../../Managers/DataManager";
import { ShopItemDefine } from "../../Data/ShopItemDefine";
import { ItemDefine } from "../../Data/ItemDefine";
import { CharacterDefine } from "../../Data/CharacterDefine";
import { UserService } from "../../Services/UserService";
import { RankManager } from "../../Managers/RankManager";
import { UITask } from "./UITask";
import { UICharacterDetail } from "../UICharacterDetail/UICharacterDetail";
import { Util } from "../../Utils/Util";
import { MatchService } from "../../Services/MatchService";
import { TipsManager } from "../TipsManager";
import { UIManager } from "../../../../Scripts/UI/Common/UIManager";
import AdManager from "../../../../Scripts/Platform/Sdk/AdManager";
import { EventType } from "../Common/Event/EventType";
import { DateUtil } from "../../Utils/DateUtil";
import { MessageBox, MessageBoxType } from "../Common/MessageBox";
import { AchievementVo } from '../Battle/Vo/AchievementVo';
import { UIShowItem } from '../UIShowItem';


const { ccclass, property } = _decorator;

@ccclass('UITaskItem')
export class UITaskItem extends ListViewItem {


    @property(Label)
    public taskTypeTitle = null as unknown as Label;
    @property(Label)
    public taskActiveValue = null as unknown as Label;
    @property(Sprite)
    public buttonbg = null as unknown as Sprite;
    @property(Label)
    public buttonLabel = null as unknown as Label;
    @property(Label)
    public needNum = null as unknown as Label;
    @property(Label)
    public nowValue = null as unknown as Label;
    @property(Label)
    public rewardValue = null as unknown as Label;

    public taskVo: proto.Message.NTaskVo = null;

    private mTaskId:number = null as unknown as number;

    @property(Label)
    public mReceivedTime = null as unknown as Label;

    public taskId: number;

    public SetItemInfo(taskVo: any, uITaskNode:UITask) {
        this.taskVo = taskVo;
        this.taskTypeTitle.string = taskVo.name;
        this.taskActiveValue.string = "";
        this.needNum.string = UserService.Instance.numformat(taskVo.needNum) + taskVo.needNumType;
        this.mTaskId = taskVo.id;
        if(taskVo.nowValue) {
            this.nowValue.string = UserService.Instance.numformat(taskVo.nowValue) + taskVo.needNumType;
        } else {
            this.nowValue.string = 0 + taskVo.needNumType;
        }
        if((taskVo.takeRewardTime !== undefined) && taskVo.takeRewardTime.length > 0) {
            // this.buttonbg.node.active = true;
            this.buttonbg.node.active = true;
            this.buttonbg.node.getChildByName("noactive").active = false;
            // this.buttonbg.getComponent(Sprite).node.active = false;
            this.buttonLabel.string = 'AA';
            this.mReceivedTime.string = taskVo.takeRewardTime;
        }  else {
            if (taskVo.isFinish) {
            // this.buttonbg.grayscale = true;
                this.buttonbg.node.getChildByName("noactive").active = true;
                this.buttonbg.node.active = true;
                this.buttonLabel.string = 'AA';
                this.mReceivedTime.string = "";
            } else {
                this.mReceivedTime.string = "";
                this.buttonbg.node.active = false;
            }
        }
        
        this.rewardValue.string = UserService.Instance.numformat(taskVo.reward) + " ";
       
    }

    public async onClick() {
        if (!this.taskVo) {
            return;
        }
        if (this.taskVo.takeRewardTime.length > 0) {
            MessageBox.Show("AAA AA AAAAA.");
            return;
        }
        UserService.Instance.SendRewardTaskBox(0, this.mTaskId);
    }

    onDestroy() {
        //console.log('onDestroy')
    }
}