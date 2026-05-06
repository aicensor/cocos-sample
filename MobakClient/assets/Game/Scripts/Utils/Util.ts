import { game, Node, view, director, tween, Vec3, sys } from "cc";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { DataManager } from "../Managers/DataManager";
import { Creature } from "../UI/Battle/Enities/Creature";
import { NetConfig } from "../Network/NetConfig";
import { DataUtil } from "./DataUtil";
import { NetClient } from "../Network/NetClient";
import { NetClientBattle } from "../Network/Battle/NetClientBattle";
import { User } from "../Models/User";
import { Constant } from "../../../Scripts/Utils/Constant";
import { BattleGlobal } from "../UI/Battle/Utils/BattleGlobal";

export class Util {
    private static isLogin: boolean = false;  //是否登录
    public static roomModeType:number = 0;  //房间模式类型 0、常规对局 1、自由对局  

    public static set IsLogin(value: boolean) {
        // //console.log('set IsLogin')
        this.isLogin = value;
        EventManager.Instance.dispatch(EventType.OnUserLoginRefresh);
    }

    public static get IsLogin(): boolean {
        return this.isLogin;
    }

    /**
     * 屏幕适配 有widget适配了
     * @param node 
     */
    public static ScreenAdapt(node: Node) {
        // let currentSize = view.getVisibleSize();
        // let size = view.getDesignResolutionSize();
        // let oldBl = size.height / size.width;
        // // let bl = game.canvas.height / game.canvas.width;
        // let bl = currentSize.height / currentSize.width;
        // let scale = bl / oldBl;
        // //console.log("屏幕适配 scale="+scale)
        // node.setScale(scale, scale, scale);
    }

    /**
     * 屏幕背景图片适配
     */
    public static ScreenBgAdapt(node: Node) {
        let currentSize = view.getVisibleSize();
        let size = view.getDesignResolutionSize();  //设计分辨率 
        let bl = currentSize.width > size.width ? currentSize.width / size.width : size.width / currentSize.width;
        let bl2 = currentSize.height > size.height ? currentSize.height / size.height : size.height / currentSize.height;
        let scale = Math.max(bl, bl2)
        scale = scale * 1.1;
        node.setScale(scale, scale, scale);
    }

    /**
     * 打开窗体动画
     * @param node 
     * @param isPlayAni 
     */
    public static playOpenAni(node: Node, isPlayAni: boolean) {
        if (!node || !isPlayAni) {
            return;
        }
        let panelNode = node.getChildByName('Panel') || node;

        tween(panelNode).to(0.2, { scale: new Vec3(1.1, 1.1, 1) }, { easing: 'backOut' }).call(() => {

        }).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).call(() => {

        }).start();
    }

    /**
     * 关闭窗体动画
     * @param node 
     * @param isPlayAni 
     */
    public static playCloseAni(node: Node, isPlayAni: boolean) {
        if (!node) {
            return;
        }
        isPlayAni = false;
        if (!isPlayAni) {
            director.getScene()?.removeChild(node);
            return;
        }
        let panelNode = node.getChildByName('Panel') || node;

        tween(panelNode).to(0.1, { scale: new Vec3(0, 0, 1) }).call(() => {
            director.getScene().removeChild(node);
        }).start();
    }

    /**
     * 按钮开始触摸动画
     * @param node 
     */
    public static btnTouchStartAni(node: Node) {
        tween(node).to(0.1, { scale: new Vec3(1.2, 1.2, 1) }).start();
    }

    /**
     * 按钮结束触摸动画
     * @param node 
     */
    public static btnTouchEndAni(node: Node) {
        tween(node).to(0.1, { scale: new Vec3(1, 1, 1) }).start();
    }

    /**
     * 保留指定位数的小数
     * @param num 小数
     * @param ws  位数
     */
    public static toFixed(num: number, ws: number): number {
        if (!num) {
            return 0;
        }
        return Number(num.toFixed(ws));
    }

    /**
     * 使用道具获取buff
     * @param itemId 道具id
     * @param target  目标
     * @param isRepeatUse 是否允许重复使用
     * @return 是否使用成功
     */
    public static UseItemGetBuff(itemId: number, target: Creature, isRepeatUse: boolean): boolean {
        let itemDefine = DataManager.Instance.items[itemId];
        let isUseSuccess = false;  //是否使用成功
        if (itemDefine) {
            if (itemDefine.Buff == null || itemDefine.Buff.length == 0) return;
            for (var buffId of itemDefine.Buff) {
                if (!buffId) {
                    continue;
                }
                var buffDefine = DataManager.Instance.buffs[buffId];
                let hasBuff = target.BuffMgr.HasBuff(buffDefine.ID);
                if (hasBuff && !isRepeatUse) {  //存在buff，不允许重复
                    continue;
                }

                isUseSuccess = true;
                //console.log(buffId + '==' + buffDefine);
                target.AddBuf(null, buffDefine);
            }
        }
        return isUseSuccess;
    }

    /**
     * 重新登录
     */
    public static ReLogin() {
        //console.log('Util.ReLogin')
        Util.IsLogin = false;
        Constant.token = '';
        NetClient.Instance.closeCurrentSocket();
        NetClientBattle.Instance.closeCurrentSocket();
        director.loadScene('Preload');
    }

    /**
     * 跳转到战斗服
     */
    public static ToBattleScene() {
        //connect to the battle server
        let ipPortArr = User.Instance.room.ipPortStr.split(":");
        if (sys.platform == Constant.WECHAT_GAME && sys.isMobile) {   //micro trans platform
            // NetConfig.battleUrl = ipPortArr[0];
            // NetConfig.battlePort = parseInt(ipPortArr[3]);
        } else {
            let qianZhui = Constant.websocketUrl.substring(0, Constant.websocketUrl.indexOf(':'));
            let port = qianZhui == 'wss' ? parseInt(ipPortArr[2]) + 1 : ipPortArr[2];
            // NetConfig.battleUrl = qianZhui + '://' + ipPortArr[0] + ':' + port + '/ws';
        }

        console.log('battlesServerUrl' + NetConfig.battleUrl, NetConfig.battlePort)
        NetClientBattle.Instance.Connect();  //连接战斗服
        // NetClient.Instance.closeCurrentSocket();  //断开大厅服连接        
        let isSuccess = false;
        if(BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree){  //3v3
            isSuccess = director.loadScene(Constant.MapMode);
        }else if(BattleGlobal.playingMethod == Constant.PlayingMethod.OnlineBattle){ //联机大乱斗
            isSuccess = director.loadScene('Map02');
        }
        //console.log('跳转到战斗服 ToBattleScene isSuccess='+isSuccess)
    }


    /**
     * 获取文本内容
     * @param msg 
     */
    public static getChatContent(msg: string, enterFontCount: number): string {
        let contentStr = '';
        let tempStr = '';
        let startFlag = false;
        let endFlag = false;
        let i = 0;
        for (let char of msg) {
            i++;
            if (enterFontCount != -1 && i % enterFontCount == 0) {  //换行
                char += '\n';
            }
            if (char == '[') {
                startFlag = true;
            }
            if (char == ']') {
                endFlag = true;
            }
            if (startFlag || endFlag) {
                tempStr += char;
            }
            if (startFlag && endFlag) {
                startFlag = endFlag = false;
                //替换表情
                let chatIconId = tempStr.replace('[', '').replace(']', '');
                contentStr += "<img src='" + chatIconId + "' width=25 height=25 />";
                tempStr = '';
                continue;
            }
            if (startFlag || endFlag) {
                continue;
            }
            contentStr += char;
        }
        contentStr += tempStr;
        // //console.log('contentStr='+contentStr)
        // return '<color=#000000>' + contentStr + '</color>';
        return contentStr;
    }

    

}