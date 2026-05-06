import { UIMessageBox } from "./UIMessageBox";
import { instantiate, Node } from "cc";
import { LogUtil } from "../../Log/LogUtil";
import { Util } from "../../Utils/Util";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";

export class MessageBox {
    static cacheObject: any = null;
    static msgbox: UIMessageBox;
    static mMessage: string;

    public static async Init() {
        if (!this.cacheObject) {
            this.cacheObject = LoadResUtil.loadPrefab("UIMessageBox");
        }
    }

    public static async Show(message: string, title: string = "", type: MessageBoxType = MessageBoxType.Information, btnOK: string = "", btnCancel: string = ""): Promise<UIMessageBox> {
        // LogUtil.log('MessageBox:Show')
        if (!this.cacheObject) {
            this.cacheObject = LoadResUtil.loadPrefab("UIMessageBox");
        }
        this.mMessage = message;
        
        let node = instantiate(this.cacheObject) as Node;
        //屏幕适配
        Util.ScreenAdapt(node);

        this.msgbox = node.getComponent(UIMessageBox) as UIMessageBox;
        this.msgbox.Init(title, message, type, btnOK, btnCancel);
        return this.msgbox;
    }

    public static isShowing(){
        return this.msgbox && this.msgbox.node && this.msgbox.node.active;
    }

    public static OnClickYes(): void {
        LogUtil.log('MessageBox:Show')
        if (this.msgbox) {
            this.msgbox.OnClickYes();
        }
    }
}

export enum MessageBoxType {
    /// <summary>
    /// Information Dialog with OK button
    /// </summary>
    Information = 1,

    /// <summary>
    /// Confirm Dialog whit OK and Cancel buttons
    /// </summary>
    Confirm = 2,

    /// <summary>
    /// Error Dialog with OK buttons
    /// </summary>
    Error = 3
}