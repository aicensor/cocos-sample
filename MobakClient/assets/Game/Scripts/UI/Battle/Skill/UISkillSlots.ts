import { _decorator, Component, Node, Rect, Sprite, Vec3, Label, SpriteFrame } from 'cc';
import { UISkillSlot } from './UISkillSlot';
import { BattleManager } from '../Managers/BattleManager';
import { SkillType } from '../enums/SkillType';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { UIKillTips } from '../UI/UIKillTips';
import { LevelManager } from '../Managers/LevelManager';
const { ccclass, property } = _decorator;

@ccclass('UISkillSlots')
export class UISkillSlots extends Component {

    @property([UISkillSlot])
    public slots:Array<UISkillSlot>=[];
    @property([Node])
    public skillPlus:Array<Node> = [];
    @property([Label])
    public skillPlusValues:Array<Label> = [];

    @property([Node])
    public skillLvProgressNodes:Array<Node> = [];
    static Instance: any;

	// Use this for initialization
	onLoad () {
        EventManager.Instance.addListener(EventType.OnBattleGameIn,this.UpdateSkills,this);
        EventManager.Instance.addListener(EventType.OnLvUpRefreshUI,this.OnLvUpRefreshUI,this);
    }
	
	// Update is called once per frame
	public async UpdateSkills () {
        //debugger
        if(!BattleManager.Instance.currentCharacter)return; // Added by kky1106

        var Skills = BattleManager.Instance.currentCharacter.SkillMgr.Skills;
       // console.log('UISkillSlots UpdateSkills Skills=', Skills)
        // let skillIdx:number = 0;
        for(var skill of Skills){
            let currentUISkillSlot:UISkillSlot=null;
            for(var uiSkillSlot of this.slots){
                // console.log(uiSkillSlot.type+'========'+skill.Define.Type.toString())
                if(skill.Define.Type && uiSkillSlot.type == skill.Define.Type.toString()){  //技能卡槽类型和技能类型一致
                    currentUISkillSlot = uiSkillSlot;
                    break;
                }
            }
            if(currentUISkillSlot){
               await currentUISkillSlot.SetSkill(skill);
            }
            // skillIdx++;
        } 

        this.OnLvUpRefreshUI([[1,2,3]]);
    }

    /**
     * 取消施法     
     */
    public onClickCancelCasting(){
        for(var uiSkillSlot of this.slots){
            uiSkillSlot.CancelCasting();
        }
    }

    public onClickSkillPlus(param: any, customEventData: number) {
        // console.log(customEventData, '  plus button clicked');
        BattleManager.Instance.currentCharacter.SkillMgr.SendSkillLvUpRequset(customEventData);

    }

    OnLvUpRefreshUI(param : any) {
        // console.log('skill-lv upgradeable skillIds : ', upgradeableSkillIds);
        if (Array.isArray(param)) {
            const upgradeableSkillIds = param[0] ?? [];   // fall‑back to empty array
    
            for (let i = 1; i < 5; i++) {
                let canUpgrade = false;
                for (const id of upgradeableSkillIds) {
                    if (i === id) {
                        canUpgrade = true;
                        break;
                    }
                }
                this.skillPlus[i - 1].active = canUpgrade;
            }
        }

        for (let i = 1; i < 5; i++) {
            let skillType = 'Skill' + i;
            let skill = BattleManager.Instance.currentCharacter.SkillMgr.GetSkillByType(skillType);
            let skillLv = skill.skillLv;
            if (skillLv == 0) {
                this.slots[i].setSkillIconGray(true);
                this.skillPlusValues[i - 1].string = '';
                this.skillLvProgressNodes[i - 1].getComponent(Sprite).fillRange = 0;
            } else {
                this.slots[i].setSkillIconGray(false);
                this.skillPlusValues[i - 1].string = skillLv + '';
                if (i == 4) {
                    this.skillLvProgressNodes[i - 1].getComponent(Sprite).fillRange = -0.3333 * skillLv;
                } else {
                    this.skillLvProgressNodes[i - 1].getComponent(Sprite).fillRange = -0.25 * skillLv;
                }
            }
        }
    }

    onDestroy(){
        EventManager.Instance.removeAll(this);
    }
}