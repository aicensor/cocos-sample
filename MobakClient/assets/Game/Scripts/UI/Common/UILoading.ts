import { _decorator, director, Node } from "cc";
import { Util } from "../../Utils/Util";
import { EventManager } from "./Event/EventManager";
import { UIWindow } from "./UIWindow";
const { ccclass, property } = _decorator;

@ccclass('UILoading')
export class UILoading extends UIWindow {

    @property(Node)
    public mIcon: Node;

    public Show(){
        director.getScene()?.addChild(this.node);
    }

    public Hide(): void {
        //console.log("===UI Loading Hide===");
        director.getScene()?.removeChild(this.node);
        this.destroy();
        this.Close();
    }
}