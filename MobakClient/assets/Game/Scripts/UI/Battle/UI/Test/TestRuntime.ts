import { _decorator, Component, Node, Vec3, MeshRenderer, EditBox, Label, Camera } from 'cc';
import { BattleGlobal } from '../../Utils/BattleGlobal';
const { ccclass, property } = _decorator;
import Decimal from "decimal.js";
import { User } from '../../../../Models/User';
import { BattleManager } from '../../Managers/BattleManager';
import { Creature } from '../../Enities/Creature';
import { Util } from '../../../../Utils/Util';
import { CreatureManager } from '../../Managers/CreatureManager';
import { TeamType2 } from '../../enums/TeamType2';
import { Constant } from '../../../../../../Scripts/Utils/Constant';
import { MathUtil } from '../../../../Utils/MathUtil';

@ccclass('TestRuntime')
export class TestRuntime extends Component {

    @property(Node)
    Map : Node;

    @property(Camera)
    camera1 : Camera;

    @property(Camera)
    camera2 : Camera;
    onEnable(){
    //    this.chaZhiSet();
    }

    // private chaZhiSet(){
    //     this.currentCharacter = BattleManager.Instance.currentCharacter;
    //     this.creatureChaZhiLabel.string = BattleGlobal.creatureChaZhi+'';
    //     // this.hpChaZhiLabel.string = BattleGlobal.hpChaZhi+'';
    //     this.speedLabel.string = Util.toFixed(this.currentCharacter.attributes.Speed.toNumber(), 1)+'';
    //     this.rotateChaZhiLabel.string = BattleGlobal.rotateChaZhi+'';
    //     this.piaoZiChaZhiLabel.string = BattleGlobal.piaoZiChaZhi+'';
        
    // }

    public show(){
       this.node.active = true;
       let boss = CreatureManager.Instance.GetCreatureByClassTeamType2(Constant.CharacterClass.Boss, TeamType2.Neutral);
       if(boss){
         console.warn('boss 位置=========================', boss.node.parent.worldPosition)
       }
    }

    public onClickMapOn() {
        this.Map.active = true;
    }

    public OnClickMapOff() {
        this.Map.active = false;
    }

    public onClickFogOn() {
        BattleGlobal.fogIsOn = true;
    }

    public onClickFogOff() {
        BattleGlobal.fogIsOn = false;
        let creatureMap = CreatureManager.Instance.creatureMap;
        let creatureData = creatureMap.data;
        for (let entityId in creatureData) {
            let creature = creatureMap.get(entityId) as Creature;
            // if(creature.battleAttribute.StealthCount > 0){  //查找目标，已经隐身
            //     continue;
            // }
            creature.node.active = true;
        }
        let MapLoL = BattleManager.Instance.MapLoL;
        MapLoL.children.forEach(node => {
            node.active = true;
        })
    }

    public onClickColliderOn() {
        BattleGlobal.colliderIsOn = true;
    }

    public onClickColliderOff() {
        BattleGlobal.colliderIsOn = false;
    }

    public onClickCamera1On() {
        this.camera1.camera.enabled = true;
    }

    public onClickCamera1Off() {
        this.camera1.camera.enabled = false;

    }

    public onClickCamera2On() {
        this.camera2.camera.enabled = true;

    }

    public onClickCamera2Off() {
        this.camera2.camera.enabled = false;

    }


}