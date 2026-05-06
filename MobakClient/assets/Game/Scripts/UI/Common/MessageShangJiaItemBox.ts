import { UIShangJiaItemBox } from "./UIShangJiaItemBox";
import { instantiate, Node } from "cc";
import { LogUtil } from "../../Log/LogUtil";
import { Util } from "../../Utils/Util";
import { ItemDefine } from "../../Data/ItemDefine";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";

export class MessageShangJiaItemBox {
    static cacheObject: any = null;

    public static async Show(title: string, itemDefine: ItemDefine): Promise<UIShangJiaItemBox> {
        LogUtil.log('MessageShangJiaItemBox:Show')
        if (!this.cacheObject) {
            this.cacheObject = LoadResUtil.loadPrefab("UIShangJiaItemBox");
        }

        let node = instantiate(this.cacheObject) as Node;
        //屏幕适配
        Util.ScreenAdapt(node);

        let msgbox = node.getComponent(UIShangJiaItemBox) as UIShangJiaItemBox;
        msgbox.Init(title, itemDefine);
        return msgbox;
    }

}