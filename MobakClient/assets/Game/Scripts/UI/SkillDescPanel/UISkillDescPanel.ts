import { _decorator, Component, Node, Label, Vec3 } from 'cc';
import { SkillDefine } from '../../Data/SkillDefine';
const { ccclass, property } = _decorator;

@ccclass('UISkillDescPanel')
export class UISkillDescPanel extends Component {


    @property(Label)
    private nameLabel:Label = null;
    @property(Label)
    private cdLabel:Label = null;
    @property(Label)
    private contentLabel:Label = null;

    private posVec3 = new Vec3();
    onLoad() {
      this.posVec3.set(this.node.position);
    }


    /**
     * 显示技能数据
     * @param define 技能定义
     */
     public show(define:SkillDefine, skillBtn?:Node, xOffset:number = 0, yOffset:number = 0){
        this.nameLabel.string = define.Name;
        let cdStr = 'AAAA:';
        for (let i = 0; i < define.CD.length; i++) {
          const cd = define.CD[i] / 1000;
          if (i == define.CD.length - 1) {
            cdStr += cd + 'A'
          } else {
            cdStr += cd + '/'
          }
        }
        this.cdLabel.string = cdStr;
        // this.cdLabel.string = 'AAAA:' + (define.CD[0] / 1000) + '/' + (define.CD[1] / 1000) + '/' + (define.CD[2] / 1000) + '/' + (define.CD[3] / 1000) + '/' + 'A';
        this.contentLabel.string = define.Description;
        if(skillBtn){
          let pos = skillBtn.worldPosition;
          this.node.setPosition(this.posVec3.x, this.posVec3.y, this.posVec3.z);
          this.node.setWorldPosition(pos.x + xOffset, pos.y + yOffset, pos.z);
        } else {
          let pos = this.posVec3;
          this.node.setPosition(pos.x + xOffset, pos.y + yOffset, pos.z);
        }
        
    }


}


