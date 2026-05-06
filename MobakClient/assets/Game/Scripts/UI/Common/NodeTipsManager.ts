import { _decorator, Component, Node, game, Prefab, instantiate, director, v2, Label, view, math, tween, Vec3, UIOpacity, Tween } from 'cc';
import { WindosAni } from './enums/WindosAni';
import { NodeTipsVo } from '../../Vo/NodeTipsVo';
import { EventManager } from './Event/EventManager';
import { EventType } from './Event/EventType';
const { ccclass, property } = _decorator;

/**
 * 节点提示工具类
 * 注意：节点需要默认隐藏，用以触发打开节点事件
 */
@ccclass('NodeTipsManager')
export class NodeTipsManager extends Component {

    public static Instance: NodeTipsManager = null;
    private nodeTipsList: Array<NodeTipsVo> = []; //节点提示集合

    start() {
        director.addPersistRootNode(this.node);
        NodeTipsManager.Instance = this;
        
    }

    /**
     * 重置存活时间
     */
    public ResetSurvivalTime(){
        if (this.nodeTipsList.length > 0) {
            let nodeTipsVo = this.nodeTipsList[0];
            if(nodeTipsVo.node.active){  //已打开
              nodeTipsVo.survivalTime = nodeTipsVo.maxSurvivalTime;
            }
        }
    }

    update(dt:number) {
        if (this.nodeTipsList.length > 0) {
            try {
                let nodeTipsVo = this.nodeTipsList[0];
                if(!nodeTipsVo.node.active){  //未打开
                    this.openAni(nodeTipsVo);
                }
                nodeTipsVo.survivalTime -= dt * 1000;
                if(nodeTipsVo.survivalTime <= 0){  //到达关闭时间
                    this.closeAni(nodeTipsVo);
                    this.nodeTipsList.splice(0, 1);
                }
            } catch (err) {
              console.error('NodeTipsManager err 异常', err)
             try { 
               for (let i = 0; i < this.nodeTipsList.length; i++) {
                 let nodeTipsVo = this.nodeTipsList[i];
                 if(nodeTipsVo){
                    this.closeAni(nodeTipsVo);
                 }
               }
               this.nodeTipsList = [];
             } catch (err2) {
              console.error('NodeTipsManager err2 异常', err2)
             }
            }
          }
    }

    /**
     * 打开节点提示
     * @param node 节点
     * @param survivalTime 存活时间
     * @param openAni 打开动画
     * @param closeAni 关闭动画
     */
    public openNodeTips(node:Node, survivalTime:number, openAni:WindosAni, closeAni:WindosAni, listenerObj ?: any, param ?: any){
       let nodeTipsVo = new NodeTipsVo(node, survivalTime, openAni, closeAni, listenerObj, param);
       this.nodeTipsList.push(nodeTipsVo);
    }
    
    /**
     * 打开
     * @param nodeTipsVo 
     */
    private openAni(nodeTipsVo:NodeTipsVo){
        if(nodeTipsVo.openAni == WindosAni.None){
            nodeTipsVo.node.active = true;
        } 
        if(nodeTipsVo.openAni == WindosAni.flicker){   //闪烁
            nodeTipsVo.node.active = true;
            let uiOpacity= nodeTipsVo.node.getComponent(UIOpacity);
            tween(uiOpacity).to(0.5, {opacity:0}).to(0.5, {opacity:255}).union().repeatForever().start();
            // //console.log('闪烁')
        }

        //   console.error('openAni=', nodeTipsVo.param)
        if(nodeTipsVo.listenerObj){
           EventManager.Instance.dispatchObj(EventType.OnNodeTipsManagerSetData, nodeTipsVo.listenerObj, nodeTipsVo.param);
        }
    }

    /**
     * 关闭
     * @param nodeTipsVo 
     */
    private closeAni(nodeTipsVo:NodeTipsVo){
        if(nodeTipsVo.closeAni == WindosAni.None){
            nodeTipsVo.node.active = false;
        }
        Tween.stopAllByTarget(nodeTipsVo.node);
    }
}