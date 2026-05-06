import { ListViewItem } from "../../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Input, Touch, input, ProgressBar } from 'cc';
import proto from '../../../../Proto/proto.js';
import { UIWindow } from '../../Common/UIWindow';
import { User } from '../../../Models/User';
import { EventManager } from "../../Common/Event/EventManager";
import { ListView } from "../../Common/ListView/ListView";
import { DataManager } from "../../../Managers/DataManager";
import { UIZhenWangTj } from "./UIZhenWangTj";
import { ItemDefine } from "../../../Data/ItemDefine";
import { EventType } from "../../Common/Event/EventType";
import { AttackerVo } from "../Vo/AttackerVo";
import { CharacterDefine } from "../../../Data/CharacterDefine";
import { LoadResUtil } from "../../../../../Scripts/Utils/LoadResUtil";
const { ccclass, property } = _decorator;

@ccclass('UIZhenWangTjItem')
export class UIZhenWangTjItem extends ListViewItem {

  @property(Sprite)
  public avatar: Sprite = null;
  @property(Label)
  public nickname: Label = null;
  @property(Label)
  public heroName: Label = null;
  @property(Label)
  public level: Label = null;
  @property(Label)
  public zhanBi: Label = null;
  @property(Node)
  public jiBaiZhe: Node = null;   //击败者图标
  @property(ProgressBar)
  public progressBar: ProgressBar = null;
  @property(Label)
  public damage: Label = null;



  public attackerVo: AttackerVo = null;

  start() {
  }

  public async SetItemInfo(attackerVo: AttackerVo, uiZhenWangTj: UIZhenWangTj) {
    this.attackerVo = attackerVo;
    this.avatar.spriteFrame = LoadResUtil.getPictures(attackerVo.zhuGongCreature.characterDefine.Avatar);
    this.nickname.string = attackerVo.zhuGongCreature.user ? attackerVo.zhuGongCreature.user.nickname : '';
    this.heroName.string = attackerVo.zhuGongCreature.characterDefine.Name;
    this.level.string = attackerVo.zhuGongCreature.user ? attackerVo.zhuGongCreature.user.character.level + '' : '';
    this.zhanBi.string = attackerVo.zhanBi + '%';
    this.jiBaiZhe.active = !attackerVo.isZhuGongFlag;
    this.progressBar.progress = attackerVo.zhanBi / 100;
    this.damage.string = attackerVo.damage + '';
  }

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }
}