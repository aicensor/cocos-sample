import { instantiate, Node } from "cc";
import { LogUtil } from "../../Log/LogUtil";
import { Util } from "../../Utils/Util";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
import { UILoading } from "./UILoading";


export class Loading {
    static cacheObject: any = null;
    static msgbox: UILoading;

    public static async Init() {
        if (!this.cacheObject) {
            this.cacheObject = LoadResUtil.loadPrefab("UILoading");
            // //console.log("===load loading prefab===");
        }
    }

    public static async Show(): Promise<UILoading> {
        LogUtil.log('Loading:Show')
        if (!this.cacheObject) {
            this.cacheObject = LoadResUtil.loadPrefab("UILoading");
        }

        let node = instantiate(this.cacheObject) as Node;
        //屏幕适配
        Util.ScreenAdapt(node);

        this.msgbox = node.getComponent(UILoading) as UILoading;
        this.msgbox.Show();
        return this.msgbox;
    }

    public static async Hide(): Promise<void>{
        //console.log("===Loading Hide===" + (this.msgbox != null));
        this.msgbox.Hide();
    }
}
