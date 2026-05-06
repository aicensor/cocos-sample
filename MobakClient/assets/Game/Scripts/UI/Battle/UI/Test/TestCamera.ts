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

@ccclass('TestCamera')
export class TestCamera extends Component {

    @property(Label)
    public XLabel: Label = null;
    @property(Label)
    public YLabel: Label = null;
    @property(Label)
    public ZLabel: Label = null;
    
    @property(Label)
    public XAngleLabel: Label = null;
    
    @property(Label)
    public YAngleLabel: Label = null;
    
    @property(Label)
    public ZAngleLabel: Label = null;

    @property(Label)
    public fovLabel: Label = null;

    private currentCharacter:Creature;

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

    public hide(){
        this.node.active = false;
    }

    /**
     * 移动插值
     */
    public XPlus(){
        BattleGlobal.cameraXDiff += 0.1;
        this.XLabel.string = Math.round(BattleGlobal.cameraXDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.sub(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public XMinus(){
        BattleGlobal.cameraXDiff -= 0.1;
        this.XLabel.string = Math.round(BattleGlobal.cameraXDiff * 10) / 10 + '';


        // BattleGlobal.creatureChaZhi = Decimal.add(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public YPlus(){
        BattleGlobal.cameraYDiff += 0.1;
        this.YLabel.string = Math.round(BattleGlobal.cameraYDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.sub(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public YMinus(){
        BattleGlobal.cameraYDiff -= 0.1;
        this.YLabel.string = Math.round(BattleGlobal.cameraYDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.add(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public ZPlus(){
        BattleGlobal.cameraZDiff += 0.1;
        this.ZLabel.string = Math.round(BattleGlobal.cameraZDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.sub(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public ZMinus(){
        BattleGlobal.cameraZDiff -= 0.1;
        this.ZLabel.string = Math.round(BattleGlobal.cameraZDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.add(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public XAnglePlus(){
        BattleGlobal.cameraXAngleDiff += 0.1;
        this.XAngleLabel.string = Math.round(BattleGlobal.cameraXAngleDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.sub(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public XAngleMinus(){
        BattleGlobal.cameraXAngleDiff -= 0.1;
        this.XAngleLabel.string = Math.round(BattleGlobal.cameraXAngleDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.add(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public YAnglePlus(){
        BattleGlobal.cameraYAngleDiff += 0.1;
        this.YAngleLabel.string = Math.round(BattleGlobal.cameraYAngleDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.sub(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public YAngleMinus(){
        BattleGlobal.cameraYAngleDiff -= 0.1;
        this.YAngleLabel.string = Math.round(BattleGlobal.cameraYAngleDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.add(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public ZAnglePlus(){
        BattleGlobal.cameraZAngleDiff += 0.1;
        this.ZAngleLabel.string = Math.round(BattleGlobal.cameraZAngleDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.sub(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public ZAngleMinus(){
        BattleGlobal.cameraZAngleDiff -= 0.1;
        this.ZAngleLabel.string = Math.round(BattleGlobal.cameraZAngleDiff * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.add(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }

    public fovPlus(){
        BattleGlobal.cameraFov += 1;
        this.fovLabel.string = Math.round(BattleGlobal.cameraFov * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.sub(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }
    public fovMinus(){
        BattleGlobal.cameraFov -= 1;
        this.fovLabel.string = Math.round(BattleGlobal.cameraFov * 10) / 10 + '';
        // BattleGlobal.creatureChaZhi = Decimal.add(BattleGlobal.creatureChaZhi, 0.01).toNumber();
        // this.chaZhiSet();
    }

    // /**
    //  * 血条插值
    //  */
    // public jian2(){
    //     // BattleGlobal.hpChaZhi = Decimal.sub(BattleGlobal.hpChaZhi, 0.01).toNumber();
    //     // this.chaZhiSet();
    // }
    // public jia2(){
    //     // BattleGlobal.hpChaZhi = Decimal.add(BattleGlobal.hpChaZhi, 0.01).toNumber();
    //     // this.chaZhiSet();
    // }

    // /**
    //  * 速度设置
    //  */
    // public jian3(){
    //     // this.currentCharacter.attributes.Final.Speed = Decimal.sub(this.currentCharacter.attributes.Speed, 0.1);
    //     // this.currentCharacter.attributes.Basic.Speed = this.currentCharacter.attributes.Final.Speed;
    //     // this.chaZhiSet();
    // }
    // public jia3(){
    //     // this.currentCharacter.attributes.Final.Speed = Decimal.add(this.currentCharacter.attributes.Speed, 0.1);
    //     // this.currentCharacter.attributes.Basic.Speed = this.currentCharacter.attributes.Final.Speed;
    //     // this.chaZhiSet();
    // }

    // /**
    //  * 旋转插值
    //  */
    //  public jian4(){
    //     BattleGlobal.rotateChaZhi = Decimal.sub(BattleGlobal.rotateChaZhi, 0.01).toNumber();
    //     this.chaZhiSet();
    // }
    // public jia4(){
    //     BattleGlobal.rotateChaZhi = Decimal.add(BattleGlobal.rotateChaZhi, 0.01).toNumber();
    //     this.chaZhiSet();
    // }

    // /**
    //  * 飘字插值
    //  */
    //  public jian5(){
    //     BattleGlobal.piaoZiChaZhi = Decimal.sub(BattleGlobal.piaoZiChaZhi, 0.01).toNumber();
    //     this.chaZhiSet();
    // }
    // public jia5(){
    //     BattleGlobal.piaoZiChaZhi = Decimal.add(BattleGlobal.piaoZiChaZhi, 0.01).toNumber();
    //     this.chaZhiSet();
    // }
}