import { LogUtil } from "../../Log/LogUtil";
import { SocketConst } from "./../SocketConst";
import { Socket, director, sys } from "cc";
import proto from '../../../Proto/proto.js';
import { EventManager } from "../../UI/Common/Event/EventManager";
import { NetConfig } from "./../NetConfig";
import { MessageDispatch } from "./../MessageDispatch";
import { MessageBox, MessageBoxType } from "../../UI/Common/MessageBox";
import { EventType } from "../../UI/Common/Event/EventType";
import { User } from "../../Models/User";
import { NetClientBase } from "../NetClientBase";
import { LocalStorageUtil } from "../../Utils/LocalStorageUtil";
import { DataUtil } from "../../Utils/DataUtil";
import { Util } from "../../Utils/Util";
import { BattleService } from "../../Services/BattleService";
import { Constant } from "../../../../Scripts/Utils/Constant";

export class NetClientBattle extends NetClientBase {
    public static Instance: NetClientBattle = new NetClientBattle();

    public _socket: WebSocket = null;
    // public pendingMessage: NetMessageRequest2 = null;
    public connected: boolean = false;
    public udp = null;
    public wx = null;
    public timer: any = 0;
    public executeCount: number = 0;

    public Init() {
        if (this.isWx()) {   //微信平台
            this.wx = window['wx'];
        }

        let this_ = this;
        this.timer = setInterval(function () {
            this_.executeCount++;
            if (!this_.connected) {
                //微信平台判断链接是否超时
                if (this_.isWx() && this_.udp && this_.lastConnectTime != 0 &&
                    new Date().getTime() - this_.lastConnectTime >= 6000) {
                    this_.reconnect();
                    BattleService.Instance.SendHeartBeat();
                }
                return;
            }
            if (this_.isWx()) {   //微信平台
                if (!this_.udp) {
                    return;
                }
            } else {
                if (!this_._socket) {
                    return;
                }
            }
            if (this_.executeCount % 5 == 0) {   //每5秒发送心跳包
                // //console.log('NetClientBattle 发送心跳包')
                BattleService.Instance.SendHeartBeat();
            }
        }, 1000);
    }
    

    /**
    * 添加事件监听
    */
    public addEvents() {
        let this_ = this;
        if (this_.isWx()) {   //微信平台
            this.udp.onMessage(function (result) {
                this_.onReceiveMessage(result.message);
            })
            this.udp.onListening(function () {
                this_.onSocketOpen();
            })
            this.udp.onClose(async function () {
                await this_.onSocketClose();
            })
            this.udp.onError(async function (res) {
                await this_.onSocketError();
            })
        } else {
            this._socket.onmessage = function (event: MessageEvent) {
                this_.onReceiveMessage(event.data);
            }
            this._socket.onopen = function () {
                this_.onSocketOpen();
            }
            this._socket.onclose = async function () {
                await this_.onSocketClose();
            }
            this._socket.onerror = async function () {
                await this_.onSocketError();
            }
        }
    }


    /**
     * 服务器连接成功
     */
    public onSocketOpen(): void {
        // LogUtil.log("NetClientBattle 服务器连接成功");
         console.log("NetClientBattle AAAAAAA");
        this.connected = true;
        this.reconnectCount = 0;
        if (this.uiNetReconnect) {
            this.uiNetReconnect.Close();
        }
        // if(this.pendingMessage){
        //     this.SendMessage(this.pendingMessage);
        // }
        // this.pendingMessage=null;
    }

    /**
     * 服务器断开连接
     */
    public async onSocketClose() {
        // LogUtil.log("NetClientBattle 服务器断开连接");
        console.log("NetClientBattle AAAAA");
        this.connected = false;
        await this.reconnect();
    }

    /**
     * 服务器连接错误
     */
    public async onSocketError(): Promise<void> {
        LogUtil.log("NetClientBattle 服务器连接错误");
        console.log("NetClientBattle AAAAAAA");
        this.connected = false;
        // this.closeCurrentSocket();
        await this.reconnect();
    }

    /**
     * 收到服务器消息
     * @param e
     */
    public onReceiveMessage(data): void {
        // this.executeCount = 0;    //清空心跳执行次数
        if (!this.connected) {
            this.onSocketOpen();
        }
        let netMessage = null;//JSON.parse(data);
        if (sys.platform == Constant.BYTEDANCE_MINI_GAME) {
            netMessage = JSON.parse(data);
        } else {
            netMessage = proto.BattleMessage.NetMessageResponse.decode(new Uint8Array(data));
        }
        // //console.log('NetClientBattle 收到服务器消息：', JSON.stringify(netMessage))
        MessageDispatch.Dispatch(netMessage);
    }


    /**
     * 开始Socket连接
     */
    public Connect(): void {
        super.Connect();
        if (this.isWx()) {   //AAAAAAAAAA
            console.log("NetClientBattle isWx");
            this.udp = this.wx.createUDPSocket();
            this.udp.bind();
            this.addEvents();

            //设置token
            BattleService.Instance.SendSetTokenRequest();
        } else {
            console.log("NetClientBattle arraybuffer");
            this._socket = new WebSocket(Constant.battleSocketUrl + '?token=' + Constant.token);
            this._socket.binaryType = "arraybuffer";
            this.addEvents();
        }
    }


    /** 
     * 发送消息到服务器
     * @param message
     */
    public SendMessage(message: proto.BattleMessage.NetMessageRequest): void {
        // //console.log('NetClientBattle SendMessage platform='+sys.platform+'，message='+JSON.stringify(message)+'，connected='+this.connected+'，udp='+this.udp)
        if (this.isWx()) {   //微信平台
            if (!this.udp) {
                // if (!message.heartBeatReq) {  //非心跳包
                //   this.pendingMessage=message;
                //   //console.log('NetClientBattle pendingMessage')
                // }
                return;
            }
            // //console.log('NetClientBattle udp send start')
            let msg = proto.BattleMessage.NetMessageRequest.encode(message).finish();
            this.udp.send({
                address: NetConfig.battleUrl,
                port: NetConfig.battlePort,
                offset: 0,
                length: msg.length,
                message: new Int8Array(msg).buffer
            })

            // let msg = JSON.stringify(message);
            // this.udp.send({
            //     address: NetConfig.battleUrl,
            //     port: NetConfig.battlePort,
            //     message: msg
            // })
            // //console.log('NetClientBattle udp send success')
        } else {
            if (!this.connected || !this._socket || this._socket.readyState != WebSocket.OPEN) {
                // if (!message.heartBeatReq) {  //非心跳包
                //   this.pendingMessage=message;
                // }
                return;
            }
            let msg = null;//JSON.stringify(message);
            if (sys.platform == Constant.BYTEDANCE_MINI_GAME) {   //抖音小游戏
                // msg = new Uint8Array(proto.BattleMessage.NetMessageRequest.encode(message).finish()).buffer;
                msg = JSON.stringify(message);
            } else {
                msg = proto.BattleMessage.NetMessageRequest.encode(message).finish();
            }
            // //console.log('NetClientBattle SendMessage message=',msg)
            this._socket.send(msg);
        }
    }

    /**
     * 清理当前的Socket连接
     */
    public closeCurrentSocket() {
        super.closeCurrentSocket();
            if (this.isWx()) {   //微信平台
                this.udp = null;
            } else {
                if (this._socket) {
                    this._socket.close();
                }
                this._socket = null;
            }
            this.connected = false;
    }

    /**
     * 是否微信平台
     * @returns 
     */
    private isWx():boolean{
        if (sys.platform == Constant.WECHAT_GAME && sys.isMobile) {   //微信平台移动端支持udp
            return true;
        }
        return false;
    }
}