import { _decorator, Component, Node, EditBox, EventKeyboard, KeyCode, input, Input } from 'cc';
import { DataManager } from '../../../Managers/DataManager';
import { TipsManager } from '../../TipsManager';
import { NetConfig } from '../../../Network/NetConfig';
import { BattleManager } from '../Managers/BattleManager';
import { Creature } from '../Enities/Creature';
import { AniState } from '../enums/AniState';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { UISkillDataSet } from './UISkillDataSet';
const { ccclass, property } = _decorator;

@ccclass('UITestHero')
export class UITestHero extends Component {

    @property(UISkillDataSet)
    public uiSkillDataSet: UISkillDataSet = null;

    @property(EditBox)
    public skillDataContent: EditBox = null


    public enemyCharacter: Creature;

    public isAiLogicUpdateOn : boolean = false;

    public static Instance : UITestHero = null;

    onLoad(){
        UITestHero.Instance = this;
        // if (Constant.IsTestHeroMode) {
            input.on(Input.EventType.KEY_DOWN, this.keyDown, this)
            input.on(Input.EventType.KEY_UP, this.keyUp, this)
        // }
    }

    public show(){
        this.node.active = true;
    }

    public hide(){
        this.node.active = false;
    }

    public isActive() {
        return this.node.active;
    }

    /**
     * 保存数据
     */
    public SaveData(){
        if(this.skillDataContent.string){       
            DataManager.Instance.skills = JSON.parse(this.skillDataContent.string);    
            this.hide();
            // TipsManager.Instance.showTips('AAAA');    
        }
    }


    start() {

    }

    update(deltaTime: number) {
        
    }

    
    public keyDown() {

    }
    public keyUp(event: EventKeyboard) {
        let char = String.fromCharCode(event.keyCode);
        let isCanDown: boolean = false;
        if (event.keyCode == KeyCode.SPACE) {
            this.OnClickRefreshSkillBtn();
        }
        if (event.keyCode == KeyCode.TAB) {
            this.OnClickLvUpTest();
        }
        if (event.keyCode == KeyCode.KEY_P) {
            this.OnSkillDataSetTest();
        }
        if (event.keyCode == KeyCode.KEY_K) {
            this.OnClickKeyK();
        }
        if (event.keyCode == KeyCode.KEY_J) {
            this.OnClickKeyJ();
        }
        if (event.keyCode == KeyCode.KEY_L) {
            DataManager.Instance.Load();
            console.log('test-hero reload DataManager.Instance.Load()');

            this.OnClickKeyL();
        }
        if (event.keyCode == KeyCode.KEY_N) {
            this.OnClickAiOn();
        }
    }

    OnClickAiOn() {
        this.isAiLogicUpdateOn = !this.isAiLogicUpdateOn;
    }

    OnClickKeyI() {

    }
    OnClickKeyK() {
        
    }
    OnClickKeyJ() {
        
    }
    OnClickKeyL() {
        
    }
    public OnClickRefreshSkillBtn() {
        let skills = BattleManager.Instance.currentCharacter.SkillMgr.Skills;
        for (let i = 0; i < skills.length; i++) {
            const skill = skills[i];
            skill.cd = 0;
        }

        skills = BattleManager.Instance.enemyCharacter.SkillMgr.Skills;
        for (let i = 0; i < skills.length; i++) {
            const skill = skills[i];
            skill.cd = 0;
        }
    }
    public OnClickLvUpTest() {
        BattleManager.Instance.currentCharacter.LevelMgr.addExp(3000);
        BattleManager.Instance.enemyCharacter.LevelMgr.addExp(3000);
    }

    OnClickDeathButton() {
        BattleManager.Instance.currentCharacter.DoDeath(BattleManager.Instance.currentCharacter);
        BattleManager.Instance.enemyCharacter.DoDeath(BattleManager.Instance.enemyCharacter);
    }

    OnClickReviveButton() {
        BattleManager.Instance.currentCharacter.ResuCharacterHandle();
        BattleManager.Instance.enemyCharacter.ResuCharacterHandle();
    }

    public OnSkillDataSetTest() {
        if (this.uiSkillDataSet.isActive()) {
            this.uiSkillDataSet.hide();
        } else {
            this.uiSkillDataSet.show();
        }
    }

    private moveTimer: any = null;
    private OnClickEnemyMoveBtnForTest(param : any, value : any) {
        this.enemyCharacter = BattleManager.Instance.enemyCharacter;
        console.log('test-hero set enemy hero on UITestHero onload, enemy character name : ', this.enemyCharacter.characterDefine.Name);
        switch (value) {
            case 'left':
                if (this.moveTimer) {
                    clearInterval(this.moveTimer);
                }
                this.enemyCharacter.RotateHandle(0);

                this.moveTimer = setInterval(() => {
                    this.enemyCharacter.SetAnim(AniState.Move, true);
                    this.enemyCharacter.Move(0, this.enemyCharacter.attributes.Speed.toNumber());
                }, NetConfig.frameTime)
                console.log('test-hero OnClickEnemyMoveBtnForTest, left clicked ');
                break;
            case 'right':
                if (this.moveTimer) {
                    clearInterval(this.moveTimer);
                }
                this.enemyCharacter.RotateHandle(180);

                this.moveTimer = setInterval(() => {
                    this.enemyCharacter.SetAnim(AniState.Move, true);
                    this.enemyCharacter.Move(180, this.enemyCharacter.attributes.Speed.toNumber());
                }, NetConfig.frameTime)
                console.log('test-hero OnClickEnemyMoveBtnForTest, left clicked ');
                break;
            case 'top':
                if (this.moveTimer) {
                    clearInterval(this.moveTimer);
                }
                this.enemyCharacter.RotateHandle(270);

                this.moveTimer = setInterval(() => {
                    this.enemyCharacter.SetAnim(AniState.Move, true);
                    this.enemyCharacter.Move(270, this.enemyCharacter.attributes.Speed.toNumber());
                }, NetConfig.frameTime)
                console.log('test-hero OnClickEnemyMoveBtnForTest, left clicked ');
                break;
            case 'bottom':
                if (this.moveTimer) {
                    clearInterval(this.moveTimer);
                }
                this.enemyCharacter.RotateHandle(90);

                this.moveTimer = setInterval(() => {
                    this.enemyCharacter.SetAnim(AniState.Move, true);
                    this.enemyCharacter.Move(90, this.enemyCharacter.attributes.Speed.toNumber());
                }, NetConfig.frameTime)
                console.log('test-hero OnClickEnemyMoveBtnForTest, left clicked ');
                break;
            case 'stop':
                if (this.moveTimer) {
                    clearInterval(this.moveTimer);
                }
                this.enemyCharacter.SetAnim(AniState.Move, false);

                console.log('test-hero OnClickEnemyMoveBtnForTest, left clicked ');
                break;
        
            default:
                console.log('test-hero OnClickEnemyMoveBtnForTest, value error : ', value);
                break;
        }

    }
}


