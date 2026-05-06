import { UIMessageItemBox } from "./UIMessageItemBox";
import { instantiate, Node } from "cc";
import { LogUtil } from "../../Log/LogUtil";
import { Util } from "../../Utils/Util";
import { ItemDefine } from "../../Data/ItemDefine";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";

export class MessageItemBox {
    static cacheObject: any = null;
    static cacheBagObject: any = null;

    public static async Show(title: string, itemDefine: ItemDefine): Promise<UIMessageItemBox> {
        LogUtil.log('MessageItemBox:Show')
        if (!this.cacheObject) {
            this.cacheObject = LoadResUtil.loadPrefab("UIMessageItemBox");
        }

        let node = instantiate(this.cacheObject) as Node;
        //屏幕适配
        Util.ScreenAdapt(node);

        let msgbox = node.getComponent(UIMessageItemBox) as UIMessageItemBox;
        msgbox.Init(title, itemDefine, false);//false
        return msgbox;
    }

    public static async ShowForBag(title: string, itemDefine: ItemDefine): Promise<UIMessageItemBox> {
        LogUtil.log('MessageItemBox:ShowForBag')
        if (!this.cacheBagObject) {
            this.cacheBagObject = LoadResUtil.loadPrefab("UIMessageItemBox");
        }

        let node = instantiate(this.cacheBagObject) as Node;
        //屏幕适配
        Util.ScreenAdapt(node);

        let msgbox = node.getComponent(UIMessageItemBox) as UIMessageItemBox;
        msgbox.Init(title, itemDefine, true);//true
        return msgbox;
    }

}