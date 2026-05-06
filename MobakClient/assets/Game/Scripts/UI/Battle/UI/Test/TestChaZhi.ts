import { _decorator, Component, Node, Vec3, MeshRenderer, EditBox, Label } from 'cc';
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

@ccclass('TestChaZhi')
export class TestChaZhi extends Component {

    @property(Label)
    public creatureChaZhiLabel: Label = null;
    @property(Label)
    public hpChaZhiLabel: Label = null;
    @property(Label)
    public speedLabel: Label = null;
    private currentCharacter:Creature;
    @property(Label)
    public rotateChaZhiLabel: Label = null;
    @property(Label)
    public piaoZiChaZhiLabel: Label = null;  //飘字插值

    onEnable(){
       this.chaZhiSet();
    }

    private chaZhiSet(){
        this.currentCharacter = BattleManager.Instance.currentCharacter;
        this.creatureChaZhiLabel.string = BattleGlobal.creatureChaZhi+'';
        // this.hpChaZhiLabel.string = BattleGlobal.hpChaZhi+'';
        this.speedLabel.string = Util.toFixed(this.currentCharacter.attributes.Speed.toNumber(), 1)+'';
        this.rotateChaZhiLabel.string = BattleGlobal.rotateChaZhi+'';
        this.piaoZiChaZhiLabel.string = BattleGlobal.piaoZiChaZhi+'';
        
    }

    public show(){
       this.node.active = true;
       let boss = CreatureManager.Instance.GetCreatureByClassTeamType2(Constant.CharacterClass.Boss, TeamType2.Neutral);
       if(boss){
         console.warn('boss 位置=========================', boss.node.parent.worldPosition)
       }
    }

    public hide(){
        this.node.active = false;
    }

    /**
     * 移动插值
     */
    public jian1(){
        BattleGlobal.creatureChaZhi = Decimal.sub(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        this.chaZhiSet();
    }
    public jia1(){
        BattleGlobal.creatureChaZhi = Decimal.add(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        this.chaZhiSet();
    }

    /**
     * 血条插值
     */
    public jian2(){
        // BattleGlobal.hpChaZhi = Decimal.sub(BattleGlobal.hpChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public jia2(){
        // BattleGlobal.hpChaZhi = Decimal.add(BattleGlobal.hpChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }

    /**
     * 速度设置
     */
    public jian3(){
        // this.currentCharacter.attributes.Final.Speed = Decimal.sub(this.currentCharacter.attributes.Speed, 0.1);
        // this.currentCharacter.attributes.Basic.Speed = this.currentCharacter.attributes.Final.Speed;
        // this.chaZhiSet();
    }
    public jia3(){
        // this.currentCharacter.attributes.Final.Speed = Decimal.add(this.currentCharacter.attributes.Speed, 0.1);
        // this.currentCharacter.attributes.Basic.Speed = this.currentCharacter.attributes.Final.Speed;
        // this.chaZhiSet();
    }

    /**
     * 旋转插值
     */
     public jian4(){
        BattleGlobal.rotateChaZhi = Decimal.sub(BattleGlobal.rotateChaZhi, 0.01).toNumber();
        this.chaZhiSet();
    }
    public jia4(){
        BattleGlobal.rotateChaZhi = Decimal.add(BattleGlobal.rotateChaZhi, 0.01).toNumber();
        this.chaZhiSet();
    }

    /**
     * 飘字插值
     */
     public jian5(){
        BattleGlobal.piaoZiChaZhi = Decimal.sub(BattleGlobal.piaoZiChaZhi, 0.01).toNumber();
        this.chaZhiSet();
    }
    public jia5(){
        BattleGlobal.piaoZiChaZhi = Decimal.add(BattleGlobal.piaoZiChaZhi, 0.01).toNumber();
        this.chaZhiSet();
    }
}