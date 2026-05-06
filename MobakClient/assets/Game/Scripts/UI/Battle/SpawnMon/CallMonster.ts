import { _decorator, Component, Node, Enum, CCBoolean, Prefab, instantiate, CCInteger, Vec3 } from 'cc';
import { TeamType2 } from '../enums/TeamType2';
import { Creature } from '../Enities/Creature';
import { CreatureType } from '../enums/CreatureType';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { DataManager } from '../../../Managers/DataManager';
import { UIMinimapManager } from '../Minimap/UIMinimapManager';
const { ccclass, property } = _decorator;

/**
 * 召唤怪
 */
@ccclass('CallMonster')
export class CallMonster extends Component{

    @property({
        type: CCInteger,
        range: [0, 999999999, 1],
        tooltip: '生物配置id'
    })
    public characterId:number;

    @property(Node)
    public callMonsterNode:Node;

    @property(Node)
    public blueNode:Node;
    @property(Node)
    public redNode:Node;

  @property({
    type: [Node],
    tooltip: '蓝队寻路点节点集合'
  })
  public blueMoveWayNodeArr:Array<Node> = [];

  @property({
    type: [Node],
    tooltip: '红队寻路点节点集合'
  })
  public redMoveWayNodeArr:Array<Node> = [];



  start(){
    this.callMonsterNode.active = false;
  }

    public create(teamType2:TeamType2, idx:number=undefined){
    //     if(teamType2 == TeamType2.Blue){  //蓝队
    //       this.node.setRotation(this.blueNode.rotation)
    //       this.node.setPosition(this.blueNode.position);
    //     }else if(teamType2 == TeamType2.Red){  //红队 
    //       this.node.setRotation(this.redNode.rotation)
    //       this.node.setPosition(this.redNode.position);
    //     }
    //   let characterDefine = DataManager.Instance.characters[this.characterId];
    //   let monster:Creature = BattleGlobal.CreateCreature(characterDefine, teamType2, CreatureType.Monster, this.callMonsterNode,
    //   undefined, undefined, idx); 
    //   if(!idx){
    //     //小地图大怪创建
    //     UIMinimapManager.Instance.callMonsterCreate(monster);
    //   }
    //   this.callMonsterNode.active = true;
    } 
}