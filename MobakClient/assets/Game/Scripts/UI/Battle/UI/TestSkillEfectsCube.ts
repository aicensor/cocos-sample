import { _decorator, Component, Node, Vec3, MeshRenderer } from 'cc';
import { Bullet } from '../Models/Bullet';
import { MathUtil } from '../../../Utils/MathUtil';
import { NetConfig } from '../../../Network/NetConfig';
import { LogicRenderConvert } from '../Utils/LogicRenderConvert';
import { Skill } from '../Models/Skill';
const { ccclass, property } = _decorator;

@ccclass('TestSkillEfectsCube')
export class TestSkillEfectsCube extends Component {

    public static Instance:TestSkillEfectsCube=null;

    private bullet:Bullet;
    private skill:Skill;

    onLoad() {
        //console.log('TestSkillEfectsCube onLoad')
        TestSkillEfectsCube.Instance = this;
        this.getComponent(MeshRenderer).enabled = false;
    }

    public CastTestEffects(bullet:Bullet,skill:Skill){
        this.bullet = bullet;
        this.skill = skill;
        this.getComponent(MeshRenderer).enabled = true;
        this.node.setScale(this.skill.Define.BulletWidth, 1, 0.1);
    }

    private tempVec3 = new Vec3();
    update(dt:number) {
        if(this.bullet && !this.bullet.Stoped && this.skill && this.skill.Define.RealDetection){
            let dtms = dt * 1000;
            this.tempVec3.set(LogicRenderConvert.LogicToRender_Value(this.bullet.positionX), this.node.worldPosition.y, LogicRenderConvert.LogicToRender_Value(this.bullet.positionZ));
            this.node.setWorldPosition(MathUtil.lerp(this.node.worldPosition, this.tempVec3, dtms, NetConfig.frameTime));
        }else{
            this.getComponent(MeshRenderer).enabled = false;
        }
    }
}


