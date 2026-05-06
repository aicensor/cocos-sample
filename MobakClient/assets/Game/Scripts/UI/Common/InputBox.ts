import { UIMessageBox } from "./UIMessageBox";
import { instantiate, Node, game } from "cc";
import { LogUtil } from "../../Log/LogUtil";
import { UIInputBox } from "./UIInputBox";
import { Util } from "../../Utils/Util";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";

export class InputBox{
    static cacheObject:any = null;

    public static async Show(message:string, title:string="", btnOK:string = "",  btnCancel:string = "",  emptyTips:string = "内容不能为空", isShowSyncBtn:boolean = false):Promise<UIInputBox>
    {
        LogUtil.log('InputBox:Show')
        if(!this.cacheObject) 
        {
            this.cacheObject = LoadResUtil.loadPrefab("UIInputBox");
        }
        
        let node = instantiate(this.cacheObject) as Node;
        //屏幕适配
        Util.ScreenAdapt(node);
        let msgbox = node.getComponent(UIInputBox) as UIInputBox;
        msgbox.Init(title, message,  btnOK, btnCancel, emptyTips, isShowSyncBtn);
        return msgbox;
    }
}
