import { _decorator, Component, Node, Sprite, Color, Label } from 'cc';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { Creature } from '../Enities/Creature';
import { BattleManager } from '../Managers/BattleManager';
import { DataManager } from '../../../Managers/DataManager';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { CharacterManager } from '../Managers/CharacterManager';
import { RandomUtil } from '../Utils/RandomUtil';
import { CreatureType } from '../enums/CreatureType';
import { CreatureManager } from '../Managers/CreatureManager';
import { CharacterDefine } from '../../../Data/CharacterDefine';
import { TeamType2 } from '../enums/TeamType2';
import { BattleSoundTipsManager } from '../Managers/BattleSoundTipsManager';
import { User } from '../../../Models/User';
import { SoundDefine } from '../../../../../Scripts/Sound/SoundDefine';
import { Constant } from '../../../../../Scripts/Utils/Constant';
import { HashMap } from '../../../../../Scripts/Utils/HashMap';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';
const { ccclass, property } = _decorator;

@ccclass('UIKillTips')
export class UIKillTips extends Component {

    @property(Sprite)
    public killBgSprite: Sprite = null;    //击杀背景
    @property(Sprite)
    public KilledBgSprite: Sprite = null;    //被击杀背景
    @property(Sprite)
    private killAvatarSprite: Sprite = null;  //击杀头像
    @property(Sprite)
    private KilledAvatarSprite: Sprite = null;  //被击杀头像
    @property(Sprite)
    private KilledChaSprite: Sprite = null;  //被击杀×
    @property(Node)
    private zhuGongNode: Node = null;  //助攻节点
    @property([Sprite])
    private zhuGongSpriteArr: Array<Sprite> = [];  //助攻节点集合
    @property([Sprite])
    private zhuGongAvatarArr: Array<Sprite> = [];  //助攻头像集合
    @property(Label)
    private username1: Label = null;
    @property(Label)
    private username2: Label = null;

    @property(Label)
    public tipsLabel: Label = null;  //提示文字

    onLoad() {
        EventManager.Instance.addListener(EventType.OnNodeTipsManagerSetData, this.setData, this);
        this.node.active = false;
    }

    onEnable() {  //打开
        this.zhuGongNode.active = false;
        this.KilledChaSprite.node.active = false;
        for (let j = 0; j < this.zhuGongSpriteArr.length; j++) {
            let zhuGongSprite = this.zhuGongSpriteArr[j];
            zhuGongSprite.node.active = false;
        }
    }

    /**
     * 设置数据
     * @param killCreature  击杀者
     * @param KilledCreature   被击杀者
     */
    public setData(param: any) {
        param = param[0];
        // //console.log('UIKillTips param=', param)

        let killCreature = CreatureManager.Instance.GetCreature(param[0], true);
        let killedCreature = CreatureManager.Instance.GetCreature(param[1], true);
        let killLianXuRenTou = param[2] as number;
        let killedLianXuRenTou = param[3] as number;
        // console.error('UIKillTips param2222=', param)
        if (!killCreature || !killedCreature) {
            this.node.active = false;
            return;
        }

        this.killedControl(true);
        let isPlaySound: boolean = false;  //是否已播放音效
        let isPlayBgSound: boolean = true;  //播放背景音效
        let volumeScale: number = 1.5; //音量缩放系数
        if (killCreature.creatureType == CreatureType.Character &&
            killedCreature.creatureType == CreatureType.Character) {   //击杀者和被击杀者是角色
            /**
             * 
    击杀提示语新增  第一滴血!、击败、二连击破!、锋芒毕露!、大杀特杀!、无坚不摧!、无人能挡!、横扫千军!、天下无双! 
    1、开局第一个人头显示  第一滴血!
    2、第一次击杀显示  击败
    3、连续击杀两个人头中途未死亡并且30秒内  二连击破!  否则：随机 锋芒毕露!、无坚不摧!
    4、连续击杀三个人头及以上，随机显示其它的
    5、中途死亡一次则从头开始
             */
            //击杀提示文字
            if (killedLianXuRenTou > 1) {  //死亡者连续击杀人头大于1
                this.tipsLabel.string = 'AA';
                BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Termination, undefined, isPlayBgSound, volumeScale);
                isPlaySound = true;
            } else if (BattleGlobal.BlueScore + BattleGlobal.RedScore == 1) {
                this.tipsLabel.string = 'A AA!';
                BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Yi_Kill, undefined, isPlayBgSound, volumeScale);
                isPlaySound = true;
            } else if (killLianXuRenTou == 1) {
                this.tipsLabel.string = 'AA';
            } else if (killLianXuRenTou >= 2) {
                if (killCreature.lianXuJiShaJianGe / 1000 < BattleGlobal.continuousKillTime) {
                    if (killLianXuRenTou == 2) {
                        this.tipsLabel.string = 'AA 2A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Er_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou == 3) {
                        this.tipsLabel.string = 'AA 3A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.San_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou == 4) {
                        this.tipsLabel.string = 'AA 4A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Si_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou == 5) {
                        this.tipsLabel.string = 'AA 5A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Wu_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou == 6) {
                        this.tipsLabel.string = 'AA 6A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Liu_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou == 7) {
                        this.tipsLabel.string = 'AA 7A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Qi_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou == 8) {
                        this.tipsLabel.string = 'AA 8A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Ba_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou == 9) {
                        this.tipsLabel.string = 'AA 9A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Jiu_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou == 10) {
                        this.tipsLabel.string = 'AA 10A AA!';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Shi_Kill, undefined, isPlayBgSound, volumeScale);
                    } else if (killLianXuRenTou > 10) {
                        this.tipsLabel.string = 'AA ' + killLianXuRenTou + 'A AA';
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Shi_Kill, undefined, isPlayBgSound, volumeScale);
                    } else {
                        this.tipsLabel.string = 'AA';
                    }
                    if (killLianXuRenTou >= 2) {
                        isPlaySound = true;
                    }
                } else {
                    this.tipsLabel.string = 'AA';
                }
            } else {
                this.tipsLabel.string = 'AA';
            }
        } else if (killedCreature.characterDefine.Class == Constant.CharacterClass.NoticeMonsters) {  //被击杀者是公告怪物
            this.tipsLabel.string = 'AA AA';
        } else if (killedCreature.characterDefine.Class == Constant.CharacterClass.Fyt) {  //被击杀者是公告怪物
            this.tipsLabel.string = 'AA';
            if (killedCreature.teamType2 == BattleManager.Instance.currentCharacter.teamType2) {  //我方
                BattleSoundTipsManager.Instance.PlaySound(SoundDefine.The_defense_tower_has_been_destroyed, undefined, isPlayBgSound, volumeScale);
            } else {
                BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Your_team_has_destroyed_the_turret, undefined, isPlayBgSound, volumeScale);
            }
        }

        //被击杀者是英雄
        if (killedCreature.creatureType == CreatureType.Character) {
            if (!isPlaySound) {  //未播放音效
                //死亡声音播放处理
                if (killedCreature.user && killedCreature.user.id == User.Instance.user.id) {    //自己被杀
                    BattleSoundTipsManager.Instance.PlaySound(SoundDefine.I_was_killed_myself, undefined, isPlayBgSound, volumeScale);
                } else if (killedCreature.teamType2 == BattleManager.Instance.currentCharacter.teamType2) {  //我方队友被杀
                    BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Our_team_member_was_killed, undefined, isPlayBgSound, volumeScale);
                } else {  //敌方队友被击杀
                    if (killCreature.user && killCreature.user.id == User.Instance.user.id) {  //击杀者是自己
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Kill_the_enemy_on_your_own, undefined, isPlayBgSound, volumeScale);
                    } else {
                        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.EnemyTeammateKilled, undefined, isPlayBgSound, volumeScale);
                    }
                }
            }
            //判断是否团灭
            let characterList = CharacterManager.Instance.characterList;
            let currentCharacter = BattleManager.Instance.currentCharacter;
            let myTeamCount: number = 0;
            let enemyTeamCount: number = 0;
            for (let character of characterList) {
                if (character.IsDeath) {
                    if (character.teamType2 == currentCharacter.teamType2) {
                        myTeamCount++;
                    } else {
                        enemyTeamCount++;
                    }
                }
            }
            if (myTeamCount >= BattleGlobal.teamCount || enemyTeamCount >= BattleGlobal.teamCount) {
                setTimeout(function () {
                    BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Mass_extinction, undefined, isPlayBgSound, volumeScale);
                }, 1000)
            }
        }

        //设置击杀者、被击杀者边框颜色
        this.killBgSprite.color = BattleGlobal.getCreatureColor(killCreature);
        this.KilledBgSprite.color = BattleGlobal.getCreatureColor(killedCreature);
        //设置击杀者、被击杀者头像
        this.killAvatarSprite.spriteFrame = LoadResUtil.getPictures(this.getKillAvatar(killCreature));
        this.KilledAvatarSprite.spriteFrame = LoadResUtil.getPictures(this.getKillAvatar(killedCreature));
        this.username1.string = killCreature?.user?.nickname;
        this.username2.string = killedCreature?.user?.nickname;
        let this_ = this;
        setTimeout(() => {
            if (this_.KilledChaSprite && this_.KilledChaSprite.node) {
                this_.KilledChaSprite.node.active = true;
            }
        }, 500);
        if (killedCreature.AttackerMgr) {
            let killedAttackers = killedCreature.AttackerMgr.Attackers;
            let map = new HashMap();
            for (let i = 0; i < killedAttackers.length; i++) {
                let killedAttacker = killedAttackers[i];
                if (killedAttacker.isZhuGongFlag) {  //助攻
                    this.zhuGongNode.active = true;
                    for (let j = 0; j < this.zhuGongSpriteArr.length; j++) {
                        let zhuGongSprite = this.zhuGongSpriteArr[j];
                        if (!zhuGongSprite.node.active) {  //
                            let entityId = killedAttacker.zhuGongCreature.entityId;
                            if (map.contains(entityId)) {  //已存在
                                continue;
                            }
                            map.put(entityId, '1');

                            zhuGongSprite.color = BattleGlobal.getCreatureColor(killedAttacker.zhuGongCreature);
                            this.zhuGongAvatarArr[j].spriteFrame = LoadResUtil.getPictures(this.getKillAvatar(killedAttacker.zhuGongCreature));
                            zhuGongSprite.node.active = true;
                            break;
                        }
                    }
                }
            }
        }
    }

    /**
     * 被击杀者控制
     * @param state 状态  true显示  false隐藏
     */
    private killedControl(state: boolean) {
        this.KilledBgSprite.node.active = state;    //被击杀背景
        this.KilledAvatarSprite.node.active = state;  //被击杀头像
        // this.KilledChaSprite.node.active = state;  //被击杀×
    }

    /**
     * 获取击杀头像
     * @param characterDefine 
     */
    private getKillAvatar(creature: Creature): string {
        let characterDefine = creature.characterDefine;
        if (creature.teamType2 == TeamType2.Red && characterDefine.RedAvatar) {  //红队
            return characterDefine.RedAvatar;
        }
        return characterDefine.Avatar;
    }

    update(deltaTime: number) {

    }
}


