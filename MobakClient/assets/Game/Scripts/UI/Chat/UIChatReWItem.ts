import { _decorator, Component, Label, Node, sys } from 'cc';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { ChatService } from '../../Services/ChatService';
import { WxGame } from '../../Platform/WxGame';
import { User } from '../../Models/User';
import proto from '../../../Proto/proto.js';
import { UIChatReW } from './UIChatReW';
const { ccclass, property } = _decorator;

@ccclass('UIChatReWItem')
export class UIChatReWItem extends ListViewItem {

    @property(Label)
    public reservedStr: Label = null as unknown as Label;
    public parent =  null as unknown as UIChatReW;

    start() {
        
    }

    onLoad(): void {
        
    }

    update(deltaTime: number) {
        
    }

    public async SetItemInfo( itemInfo: any) {
        this.reservedStr.string = itemInfo;
    }

    onClick(){
        // let parent = this.node.parent;
        // parent.parent.parent.parent.parent.parent.parent = null;
        if (sys.platform == Constant.WECHAT_GAME) {
                    let callback = (content) => {
                        ChatService.Instance.SendChat(proto.Message.ChatChannel.RoomChat, content, Constant.ChatRoomType.Room_);
                    }
                    WxGame.wxMsgCheck(User.Instance.user.id, "TESTTTTTTTTTT", callback);
                    // return '';
                } else {
                    ChatService.Instance.SendChat(proto.Message.ChatChannel.RoomChat, "TESTTTTTTTTTT", Constant.ChatRoomType.Room_);
        }
    }

}


