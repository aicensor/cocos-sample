import { Node, instantiate, director, animation, SkinnedMeshRenderer, Material, Color } from "cc";
import { AnimationEventController } from "./AnimationEventController";
import { EntityEffectManager } from "./EntityEffectManager";
import { DataManager } from "../../../Managers/DataManager";
import { AniState } from "../enums/AniState";
import { Creature } from "../Enities/Creature";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { TeamType2 } from "../enums/TeamType2";

/**
 * 残影管理器
 */
export class GhostManager {

  public static Instance: GhostManager = new GhostManager();

  public ghostCount: number = 3; //残影数量
  public ghostInterval: number = 20; //残影创建时间间隔(毫秒)

  /** 
   * 创建残影
   */
  public CreateGhost(owner: Creature) {
    console.log('创建残影 英雄id='+owner.characterDefine.ID)
    let parentNode = owner.node.parent;
    //获取父节点下的残影节点
    let ghostNode = parentNode.getChildByName('Ghost');
    if (!ghostNode) {
      ghostNode = new Node('Ghost');
      parentNode.addChild(ghostNode);
    }
    let delayTime: number = 0;  //延迟显示时间
    let childList = ghostNode.children;
    let dir = owner.teamType2 == TeamType2.Red ? 1 : -1;  //方向
    for (let i = 0; i < this.ghostCount; i++) {
      let newNode: Node = null;
      if (i >= childList.length) {  //创建
        //复制当前节点，添加到残影节点中
        newNode = instantiate(owner.node);
        newNode.active = false;
        ghostNode.addChild(newNode);
         //设置偏移位置
         let forward = owner.node.parent.forward;
         delayTime += this.ghostInterval;
         let offset = 0.004 * delayTime; //偏移距离          
         newNode.setPosition(dir * forward.x * offset, newNode.position.y, dir * forward.z * offset);

        //设置为残影，不播放帧事件
        let animationEventController = newNode.getComponent(AnimationEventController);
        animationEventController.isGhost = true;
        //获取所有的材质
        let skinnedMeshRendererArr = newNode.getComponentsInChildren(SkinnedMeshRenderer);
        if (skinnedMeshRendererArr) {
          for (let k = 0; k < skinnedMeshRendererArr.length; k++) {
            let meshRenderer = skinnedMeshRendererArr[k];
            for (let j = 0; j < meshRenderer.materials.length; j++) {
              let mat = meshRenderer.materials[j];
              //替换材质
              let newMat = BattleGlobal.ReplaceMaterial(mat, meshRenderer, j);
              newMat.setProperty('mainColor', new Color(255, 255, 255, 200 - ((i + 1) * 40))); //修改材质透明度
            }
          }
        }
      }
    }
  }

  /**
   * 显示残影
   * @param owner 
   * @param ghostAction 残影动作
   */
  public ShowGhost(owner: Creature, ghostAction: string) {
    let parentNode = owner.node.parent;
    //获取父节点下的残影节点
    let ghostNode = parentNode.getChildByName('Ghost');
    if (!ghostNode) {
      ghostNode = new Node('Ghost');
      parentNode.addChild(ghostNode);
    }
    let delayTime: number = 0;  //延迟显示时间   
    let childList = ghostNode.children;
    for (let i = 0; i < this.ghostCount; i++) {
      let newNode: Node = childList[i];
      delayTime += this.ghostInterval;

      let entityEffectManager = newNode.getComponent(EntityEffectManager);
      entityEffectManager.DelayShow(delayTime, ghostAction ? AniState[ghostAction] : null); //延迟显示

    }
  }

  /**
   * 隐藏残影节点
   * @param node 
   */
  public HideGhost(owner: Creature) {
    let ghostNode = owner.node.parent.getChildByName('Ghost');
    if (ghostNode) {
      this.setChildrenNodeActive(ghostNode, false);
    }
  }

  /**
   * 设置子节点状态
   * @param node 
   * @param active 
   */
  private setChildrenNodeActive(node: Node, active: boolean) {
    node.children.forEach(function (n) {
      n.active = active;
    }, this);
  }
}