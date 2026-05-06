import { Constant } from "db://assets/Scripts/Utils/Constant";
export class NetConfig {

    // public static specialBufferArray: boolean = false; //特殊的二进制模式
    public static binaryWebsocket: boolean = true; //是否二进制

    //public static readonly httpsUrl: string = "https://www.gryxzx.top:811/";
    //public static readonly websocketUrl: string = "wss://www.gryxzx.top:8000/ws";//北京大厅服

    // public static readonly httpsUrl: string = "https://moba2.leme2020.com:911/";
    // public static readonly websocketUrl: string = "wss://moba2.leme2020.com:9000/ws";//上海大厅服

    // public static readonly httpsUrl: string = "http://192.168.1.55:910/";
    // public static readonly websocketUrl: string = "ws://192.168.1.55:8999/ws";//本地大厅服

    // iro export
    // public static readonly httpsUrl: string = "http://192.168.1.55:910/";
    // public static readonly websocketUrl: string = "ws://192.168.1.55:8999/ws";//本地大厅服
    // iro develop
    public static readonly httpUrl: string = "http://192.168.1.55:910/";
    public static readonly websocketUrl: string = "ws://192.168.1.55:8999/ws";

    // public static battleUrl: string = Constant.battleSocketUrl;   //战斗服地址
    // public static battlePort: number = Constant.battleSocketPort;   //战斗服端口(udp连接方式时需要)
    public static battleUrl: string = Constant.battleSocketUrl;   //战斗服地址
    public static battlePort: number = Constant.battleSocketPort;   //战斗服端口(udp连接方式时需要)
    public static readonly frameTime: number = 50;  //同步帧率（毫秒）AAAAA
    public static readonly speedFactor: number = 1 * (this.frameTime / 50);  //速度因子 33/50 AA AA

    public static readonly maxReconnectCount: number = 7;  //最大重连次数
    public static readonly LiveIntervalForwardTime: number = 1 * 1000;  //直播间隔转发时间（毫秒）


}