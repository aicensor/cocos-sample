import { UIMessageBox } from "./UIMessageBox";
import { instantiate, Node, game } from "cc";
import { LogUtil } from "../../Log/LogUtil";
import { UIInput2Box } from "./UIInput2Box";
import { Util } from "../../Utils/Util";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";

export class Input2Box{
    static cacheObject:any = null;

    public static async Show(message:string, message2:string, title:string="", btnOK:string = "",  btnCancel:string = "",  emptyTips:string = "内容不能为空"):Promise<UIInput2Box>
    {
        LogUtil.log('InputBox:Show')
        if(!this.cacheObject) 
        {
            this.cacheObject = LoadResUtil.loadPrefab("UIInput2Box");
        }
        
        let node =instantiate(this.cacheObject) as Node;
        //屏幕适配
        Util.ScreenAdapt(node);
        let msgbox = node.getComponent(UIInput2Box) as UIInput2Box;
        msgbox.Init(title, message, message2,  btnOK, btnCancel, emptyTips);
        return msgbox;
    }
}
