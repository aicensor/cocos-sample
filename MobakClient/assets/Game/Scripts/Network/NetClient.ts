import { LogUtil } from "../Log/LogUtil";
import { director, sys } from "cc";
import proto from '../../Proto/proto.js';
import { EventManager } from "../UI/Common/Event/EventManager";
import { NetConfig } from "./NetConfig";
import { MessageDispatch } from "./MessageDispatch";
import { UserService } from "../Services/UserService";
import { MessageBox } from "../UI/Common/MessageBox";
import { EventType } from "../UI/Common/Event/EventType";
import { NetClientBase } from "./NetClientBase";
import { Util } from "../Utils/Util";
import { Constant } from "../../../Scripts/Utils/Constant";
import { UIManager } from "../../../Scripts/UI/Common/UIManager";

export class NetClient extends NetClientBase {

    public static Instance: NetClient = new NetClient();

    public _socket: WebSocket = null;
    public connected: boolean = false;
    public pendingMessage: proto.Message.NetMessage = null;
    public timer: any = 0;
    public executeCount: number = 0;


    public Init() {
        super.kickOut = false;
        let this_ = this;

        // Blocked by kky1106
        this.timer = setInterval(function () {
            //   //console.log('execute _socket='+this_._socket)
            if (!this_.connected) {
                return;
            }
            if (!this_._socket) {
                return;
            }
            this_.executeCount++;
            if (this_.executeCount % 10 == 0) {   //每30秒发送心跳包
                UserService.Instance.SendHeartBeat();
            }
        }, 1000);
        // ---end
    }


    /**
     * 添加事件监听
     */
    public addEvents() {
        // //console.log('NetClient addEvents')
        let this_ = this;
        this._socket.onopen = function () {
            this_.onSocketOpen();
        }
        this._socket.onclose = async function () {
            await this_.onSocketClose();
        }
        this._socket.onerror = async function (res) {
            await this_.onSocketError(res);
        }
        this._socket.onmessage = function (event: MessageEvent) {
            // //console.log('onmessage');
            this_.onReceiveMessage(event);
        }
    }

    /**
     * 服务器连接成功
     */
    public onSocketOpen(): void {
        // LogUtil.log("NetClient 服务器连接成功");
        this.connected = true;
        this.reconnectCount = 0;
        if (this.uiNetReconnect) {
            this.uiNetReconnect.Close();
        }
        if (this.pendingMessage) {
            this.SendMessage(this.pendingMessage);
        }
        this.pendingMessage = null;

    }

    /**
     * 服务器断开连接
     */
    public async onSocketClose() {
        // LogUtil.log("===onSocketClose===" + MessageBox.isShowing() + MessageBox.mMessage);
        this.connected = false;

        if(!(MessageBox.isShowing() && MessageBox.mMessage == "AA AAAA AAA AAAA AAAAAAA.")){
            UIManager.Instance.Close("UILoading");
            // MessageBox.Show("AAAA AAA AAAA AAAA.");
        }
        

        // Util.IsLogin = false;
        // if(Constant.mCurScene == "UIMain"){
        //     UIManager.Instance.CloseAll();
        //     EventManager.Instance.dispatch(EventType.OnShowLoginUI, true);
        // }else{            
        //     director.loadScene('UIMain');     
        // }
        await this.reconnect(); // Blocked by kky1106
    }

    /**
     * 服务器连接错误
     */
    public async onSocketError(res: any): Promise<void> {
        LogUtil.log("NetClient AAAAA:" + res);        
        this.connected = false;
    
        // Blocked by kky1106
        // this.closeCurrentSocket();
        await this.reconnect();
        // ---end
    }

    /**
     * 收到服务器消息
     * @param e
     */
    public onReceiveMessage(event: MessageEvent): void {
        // //console.log('====onReceiveMessage====' + JSON.stringify(event.data))
        this.executeCount = 0;    //清空心跳执行次数
        let netMessage = null;
        // if (NetConfig.specialBufferArray) {
        //     netMessage = proto.Message.NetMessage.decode(new Uint8Array(event.data));
        // }else{
        //     netMessage = JSON.parse(event.data);
        // }

        if (NetConfig.binaryWebsocket) {
            netMessage = proto.Message.NetMessage.decode(new Uint8Array(event.data));
        } else {
            netMessage = JSON.parse(event.data);
        }
        // //console.log('====NetClient Receive===' + JSON.stringify(netMessage))
        MessageDispatch.Dispatch(netMessage.Response);
    }


    /**
     * 开始Socket连接
     */
    public Connect(): void {
        super.Connect();
        if (sys.platform == Constant.WECHAT_GAME || sys.platform == Constant.BYTEDANCE_MINI_GAME) {
            // NetConfig.specialBufferArray = true;
            NetConfig.binaryWebsocket = false;
        }

        // //console.log('NetConfig.binaryWebsocket:' + NetConfig.binaryWebsocket);
        // //console.log('Constant.websocketUrl:' + Constant.websocketUrl);
        this._socket = new WebSocket(Constant.websocketUrl + '?token=' + Constant.token);
        this._socket.binaryType = "arraybuffer";
        this.addEvents();
    }



    /** 
     * 发送消息到服务器
     * @param message
     */
    public SendMessage(message: proto.Message.NetMessage): void {
        // console.log('SendMessage connected=' + this.connected + '，_socket isOpen=' + (this._socket ? (this._socket.readyState != WebSocket.OPEN) : null))
        if (!this.connected || !this._socket || this._socket.readyState != WebSocket.OPEN) {
            if (!message.Request.heartBeatReq) {  //非心跳包
                this.pendingMessage = message;
                //console.log('===NetClient pendingMessage message=' + JSON.stringify(message))
            }
            return;
        }
        let msg = null;
        // if (NetConfig.specialBufferArray) {
        //     msg = new Uint8Array(proto.Message.NetMessage.encode(message).finish()).buffer;
        // } else {
        //     msg = proto.Message.NetMessage.encode(message).finish();
        // }
        if (NetConfig.binaryWebsocket) {
            msg = proto.Message.NetMessage.encode(message).finish();
        } else {
            msg = JSON.stringify(message);
        }
        // console.log("===vincnet: SendMessage: {msg}===", msg);
        this._socket.send(msg);
    }

    /**
     * 清理当前的Socket连接
     */
    public closeCurrentSocket() {
        super.closeCurrentSocket();
        if (this._socket) {
            this._socket.close();
        }
        this._socket = null;
        this.connected = false;
    }

    public kickOutUser(): void {
        super.kickOutUser();
    }

}
