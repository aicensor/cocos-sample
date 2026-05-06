import { WindosAni } from "../UI/Common/enums/WindosAni";
import { Node } from "cc";

export class NodeTipsVo{
    public node:Node;    //节点
    public survivalTime:number;  //存活时间
    public maxSurvivalTime:number;  //最大存活时间
    public openAni:WindosAni;   //打开动画
    public closeAni:WindosAni;  //关闭动画
    public param:any;  //参数
    public listenerObj: any;  //监听对象

    constructor(node:Node, survivalTime:number, openAni:WindosAni, closeAni:WindosAni, listenerObj ?: any, param ?: any){
        this.node = node;
        this.survivalTime = survivalTime;
        this.maxSurvivalTime = survivalTime;
        this.openAni = openAni;
        this.closeAni = closeAni;
        this.listenerObj = listenerObj;
        this.param = param;
    }
}