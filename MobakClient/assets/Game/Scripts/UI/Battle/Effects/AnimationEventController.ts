import { _decorator, instantiate, Node, Component, Vec3, AnimationComponent, Prefab, UITransform } from 'cc';
import { EntityEffectManager } from './EntityEffectManager';
import { TeamType2 } from '../enums/TeamType2';
import { CreatureManager } from '../Managers/CreatureManager';
import { BattleManager } from '../Managers/BattleManager';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { SoundManager } from '../../../../../Scripts/Sound/SoundManager';
const { ccclass, property } = _decorator;

@ccclass('AnimationEventController')
export class AnimationEventController extends Component{
    
    private path: string = "Battle/";

    @property(EntityEffectManager)
    public EffectMgr:EntityEffectManager;

    public isGhost:boolean = false;  //是否为残影

    /**
     * 播放特效
     * @param name 特效prefab名称
     * @param isEffectFollowHero 释放时特效是否跟随英雄
     * @param teamType2队伍类型  0、蓝队  1、红队  2、中立
     */
    public PlayEffect(name:string, isEffectFollowHero?:boolean, teamType2?:TeamType2) {
        if(this.isGhost || BattleManager.Instance.uiBattle.isOpenUIEnterGameLoad()) {
            return;
        }
        if(BattleManager.Instance?.currentCharacter?.user?.nickname == "AA00100")console.log("***PlayEffect3 1***", name);
        this.EffectMgr.PlayEffect3(name, isEffectFollowHero, teamType2);

    }

    public PlayBoneEffect(id : number, isShow : boolean) {
        this.EffectMgr.PlayBoneEffect(id, isShow);
    }

    /**
     * 播放音效
     * @param name 音效名称
     */
    public PlaySound(name:string) {
        if(this.isGhost || BattleManager.Instance.uiBattle.isOpenUIEnterGameLoad() || BattleGlobal.isGameEndFlag) {
            return;
        }
       
        let entityId = this.node['entityId'];
        let creature = CreatureManager.Instance.GetCreature(entityId);
        //已经中断施法
        if(BattleGlobal.validateIsSkillInterrupt(creature)){
            // console.error('中断施法,播放音效退出='+(name))
            return;
        }
        let currentCharacter = BattleManager.Instance?.currentCharacter;
        if(currentCharacter && entityId == currentCharacter.entityId){   //当前角色
        //   SoundManager.Instance.PlaySound(this.path + name, true);
        }else{  //非当前角色，音量根据距离进行衰竭
          let volumeScale = BattleGlobal.getVolumeByDist(this.node.worldPosition, BattleManager.Instance.camera.worldPosition);
        //   SoundManager.Instance.playOneShot(this.path + name, volumeScale);
        }
    }
    
}