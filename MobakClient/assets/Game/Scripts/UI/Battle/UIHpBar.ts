
import { _decorator, Component, Node, Sprite, Label, Color, instantiate, UITransform, math, Vec3 } from 'cc';
import { Creature } from './Enities/Creature';
import { User } from '../../Models/User';
import { TeamType2 } from './enums/TeamType2';
import { BattleManager } from './Managers/BattleManager';
import { CreatureType } from './enums/CreatureType';
import { UIBuffIcons } from './UI/UIBuffIcons';
import { BattleGlobal } from './Utils/BattleGlobal';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { AIFyt } from './AI/AIFyt';
const { ccclass, property } = _decorator;
/**
 * 血量条
 */
@ccclass('UIHpBar')
export class UIHpBar extends Component {
   
    @property(Node)
    public HpNode:Node;
    @property(Sprite)
    public hpSprite:Sprite=null;
    @property(Label)
    public hpLabel:Label=null;
    @property(Label)
    public nameLabel:Label=null;
    @property(UIBuffIcons)
    public buffIcons:UIBuffIcons;
    @property(Sprite)
    public levelSprite:Sprite=null;
    @property(Label)
    public levelLabel:Label=null;
    
    @property(Node)
    public hpStripNode:Node = null;
    @property(Node)
    public protectedNode: Node; // iro add

    @property(Node)
    public fytLimitNode: Node; // iro add

    private owner:Creature=null;
    private width:number = 0;
    private lastHP:number = -1;   //上次记录生命
    private lastMaxHP:number = -1;  //上次记录最大生命
    private lastExp: number = -1;
    private lastLv: number = -1;

    onLoad () {
      let uiTransform = this.hpSprite.node.getComponent(UITransform);
      this.width = uiTransform.width;

    }

    onEnable(){
        this.lastHP = -1;
        this.lastMaxHP = -1;
    }

    private botHpBarScale = new Vec3(0.8, 0.8, 0.8);

    public set Owner(owner: Creature) {
        this.owner = owner;
        this.buffIcons.SetOwner(owner);
    
        if (owner.creatureType === CreatureType.Character) {
            // We no longer need the UITransform component for ordering.
            const index =
                (owner.user && owner.user.id === User.Instance.user.id) ? 999 : 888;
    
            /** 
             * Move the node to the desired sibling position.
             * If the index is larger than `parent.children.length - 1`,
             * Cocos Creator will clamp it automatically, so you can safely use 999/888
             * as before.
             */
            this.node.setSiblingIndex(index);
        } else if (owner.characterDefine.Class == Constant.CharacterClass.Soldier || owner.characterDefine.Class == Constant.CharacterClass.Natural ) {
            this.HpNode.scale = this.botHpBarScale;
        }
    }

    private tempColor = new Color();
    // private count:number = 0;
    /**
     * 设置血条信息
     * @param level 等级 
     * @param exp  经验
     * @param levelExp  等级升级经验
     * @param nickName  昵称
     * @param currentHp 当前hp
     * @param maxHp  最大hp
     * @param isCharacter 是否是角色
     * @param type 类型 1、自己  2、队友  3、敌队
     */
    private SetItemInfo(level:string, exp:number, levelExp:number, nickName:string, currentHp:number, maxHp:number, isCharacter:boolean, type:number){
        if(isCharacter){
           this.nameLabel.string = nickName;
           this.levelLabel.string = level;
           this.levelSprite.fillRange = -((exp / levelExp) || 0);
           //根据血量显示格子的间隙
           let stripCount = Math.ceil(maxHp / 600);  //条子数量
           let stripWidth = this.width / stripCount;  //条子宽度
           let startPos = -this.width / 2;  //起始位置
           let endPos = this.width / 2;  //终止位置

           let hpStripNodeArr = this.hpStripNode.children;           
           let nodePrefab:Node = null;
           for(let i = 0; i < stripCount; i++){
            let x = startPos + (stripWidth * (i + 1)); 
            if(x >= endPos){
                stripCount--;
                continue;
            }
            // if(this.count % 300 == 0){
            //   //console.log(nickName+'，x='+x)  
            // }
             let currentNode:Node = null;
             if(hpStripNodeArr.length > i){
                let node = hpStripNodeArr[i];
                node.active = true;
                nodePrefab = node;
                currentNode = node;
             }else{
                let newNode = instantiate(nodePrefab);
                this.hpStripNode.addChild(newNode);
                currentNode = newNode;    
             }            
             currentNode.setPosition(x, currentNode.position.y, currentNode.position.z);
           }
           //隐藏多余的条子           
           if(hpStripNodeArr.length > stripCount){
             for(let i = hpStripNodeArr.length - 1; i > stripCount - 1; i--){
                let node = hpStripNodeArr[i];
                node.active = false;
             }
           }
        //    this.count++;
        }else{
           this.nameLabel.string='';
        //    this.nameLabel.string = nickName;
           this.levelLabel.node.parent.active = false;
           this.hpStripNode.active = false;
        }
     
        this.hpSprite.fillRange=currentHp/maxHp;
        this.tempColor.fromHEX(type==1 ? BattleGlobal.myColor : (type==2 ? BattleGlobal.friendColor : BattleGlobal.enemyColor));
        this.hpSprite.color = this.tempColor;
        if (this.owner.characterDefine.Class == Constant.CharacterClass.Fyt || this.owner.characterDefine.Class == Constant.CharacterClass.ShuiJin) {
            this.protectedNode.getComponent(Sprite).color = this.tempColor;
        }
    }

    update(){
        if(this.owner){
            let HP = this.owner.attributes.HP.toNumber();
            let MaxHP = this.owner.attributes.MaxHP.toNumber();
            //血量没发生变更，不用更新

            let currentCharacter = BattleManager.Instance.currentCharacter;
            if(currentCharacter && this.owner.creatureType==CreatureType.Character){  //角色
                let exp = this.owner.LevelMgr.exp;
                let level = this.owner.LevelMgr.level;

                if(HP == this.lastHP && MaxHP == this.lastMaxHP && this.lastExp == exp && this.lastLv == level){
                    return;
                }
                let user = this.owner.user;
                let type = user.id==currentCharacter.user.id ? 1:(this.owner.teamType2 == currentCharacter.teamType2 ? 2 : 3);
                // this.SetItemInfo(user.character.level+'', user.character.exp, user.character.levelExp, user.nickname, HP, MaxHP, true, type);
                this.SetItemInfo(level + '', exp, this.owner.LevelMgr.lvExpMap.get(level), user.nickname, HP, MaxHP, true, type);
                this.lastExp = exp;
                this.lastLv = level;
            }else if(this.owner.creatureType==CreatureType.Monster){  //怪物
                if(HP == this.lastHP && MaxHP == this.lastMaxHP){
                    return;
                }
                let type = this.owner.teamType2==currentCharacter.teamType2 ? 2 : 3;
                this.SetItemInfo(undefined, undefined,undefined, this.owner.characterDefine.ID+'', HP, MaxHP, false, type);
            }
            this.lastHP = HP;
            this.lastMaxHP = MaxHP;

            // iro add
            if (this.owner.characterDefine.Class == Constant.CharacterClass.Fyt ||
                this.owner.characterDefine.Class == Constant.CharacterClass.ShuiJin ) {
                let script = this.owner.AI.ai as AIFyt;
                this.protectedNode.active = !script.isEnemyBotInRange;
                this.fytLimitNode.active = script.isInProtectedTimeZone;
                // if (script.isBotInRange) {
                //     this.protectedNode.active = false;
                // } else {
                //     this.protectedNode.active = true;
                // }
            }
        }
    }
 
}

