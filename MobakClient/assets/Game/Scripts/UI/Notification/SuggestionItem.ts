import { _decorator, Component, Node, Label, sys } from 'cc';
import { UserService } from '../../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('SuggestionItem')
export class SuggestionItem extends Component {

    Init (message: string, updateTime: number){
        this.node.children[0].children[0].getComponent(Label).string = message;
        this.node.children[1].getComponent(Label).string = UserService.Instance.getDateFromTimestamp(updateTime, true, 0);
    }

    Init1 (message: string, updateTime: number){
        this.node.children[1].children[0].getComponent(Label).string = message;
        this.node.children[1].children[1].getComponent(Label).string = UserService.Instance.getDateFromTimestamp(updateTime, true, 0);
    }
}


