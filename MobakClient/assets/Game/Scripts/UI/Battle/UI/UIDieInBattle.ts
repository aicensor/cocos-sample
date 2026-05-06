
import { _decorator, Component, Node, Label, Sprite, tween, UIOpacity, Vec3, Input, input, Vec2, Size, view } from 'cc';
import { Creature } from '../Enities/Creature';
import { UIZhenWangTj } from './UIZhenWangTj';
import { DataManager } from '../../../Managers/DataManager';
import { MathUtil } from '../../../Utils/MathUtil';
import { TeamType2 } from '../enums/TeamType2';
import { BattleManager } from '../Managers/BattleManager';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { UIMinimapManager } from '../Minimap/UIMinimapManager';
import { UIManager } from '../../../../../Scripts/UI/Common/UIManager';
import AdManager from '../../../../../Scripts/Platform/Sdk/AdManager';
const { ccclass, property } = _decorator;
/**
 * 死亡面板
 */
@ccclass('UIDieInBattle')
export class UIDieInBattle extends Component {

  @property(Sprite)
  public yourDieBg: Sprite = null;
  // @property(Sprite)
  // public dieTopBg:Sprite=null;  
  @property(Node)
  public bigTipNode : Node;
  @property(Label)
  public bigTimeLabel: Label = null;

  @property(Label)
  public smallTimeLabel: Label = null;
  @property(Label)
  public ljResuLabel: Label = null;

  private timer = null;
  private uiZhenWangTj: UIZhenWangTj = null;
  private startMoveVec2 = new Vec2();   //开始移动点位置
  private currentMoveVec2 = new Vec2();   //当前移动点位置
  private isMoveFlag = false;  //是否移动
  private moveTime: number = 0;  //移动时间
  private isEndFlag = false;  //是否结束点击
  private camera: Node = null;
  private currentSize: Size = new Size();

  onLoad() {
    this.camera = BattleManager.Instance.camera;
  }


  start() {
    // this.node.on(Input.EventType.TOUCH_START, this.OnTouchStart, this);
    // this.node.on(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
    // this.node.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
    // this.node.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);
    this.currentSize = view.getVisibleSize();
  }

  public addTouchEvent() {
    this.node.on(Input.EventType.TOUCH_START, this.OnTouchStart, this);
    this.node.on(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
    this.node.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
    this.node.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);
  }

  public removeTouchEvent() {
    this.node.off(Input.EventType.TOUCH_START, this.OnTouchStart, this);
    this.node.off(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
    this.node.off(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);
    this.node.off(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
  }

  public show(creature: Creature) {
    //console.log('UIDieInBattle 显示')
    //更新时间显示
    this.bigTipNode.active = true;
    this.bigTimeLabel.string = creature.getSurplusDieWaitTime() + 'AAA AA AAAAA.';
    this.smallTimeLabel.string = creature.getSurplusDieWaitTime() + 'A';
    this.ljResuLabel.string = 'AAAA:' + creature.resuCoinCount;
    clearInterval(this.timer);
    let this_ = this;
    this.timer = setInterval(function () {
      let surplusDieWaitTime = creature.getSurplusDieWaitTime();
      if (surplusDieWaitTime <= 0) {
        clearInterval(this_.timer);
        UIMinimapManager.Instance.hideKuang();  //隐藏框
        return;
      }
      if (this_.bigTimeLabel) {
        this_.bigTimeLabel.string = surplusDieWaitTime + 'AAA AA AAAAA.';
      }
      if (this_.smallTimeLabel) {
        this_.smallTimeLabel.string = surplusDieWaitTime + 'A';
      }
    }, 500);

    this.node.active = true;
    if (this.camera) {
      this.camera.getWorldPosition(this.newCameraWorldPosition);
    }
    this.schedule(() => {
      this.bigTipNode.active = false;
    }, 5, 1, 0);
    AdManager.Instance.ShowBannerAd();
  }

  /**
   * 点击阵亡统计
   */
  public async OnZhenWangTjClick() {
    this.uiZhenWangTj = await UIManager.Instance.show("UIZhenWangTj", false) as UIZhenWangTj;

  }

  public hide() {
    //console.log('UIDieInBattle 隐藏')
    clearInterval(this.timer);
    if (this.uiZhenWangTj) {
      this.uiZhenWangTj.Close();
    }
    this.node.active = false;
    AdManager.Instance.HideBannerAd();
  }


  /**
   * 触摸开始
   */
  private OnTouchStart(e) {
    e.getUIStartLocation(this.startMoveVec2);  //开始移动点
  }

  private newCameraWorldPosition: Vec3 = new Vec3();
  private touchTempVec2 = new Vec2();
  /**
   * 触摸移动
   */
  private OnTouchMove(e) {
    e.getUIStartLocation(this.touchTempVec2);

    // if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动无效
    //   this.isMoveFlag = false;
    //   return;
    // }
    // //console.log('UIDieInBattle OnTouchMove')
    e.getUILocation(this.currentMoveVec2);   //当前移动点
    let len = MathUtil.GetDistance(this.startMoveVec2.x, this.startMoveVec2.y, this.currentMoveVec2.x, this.currentMoveVec2.y);
    if (len < 2) {
      return;
    }


    this.moveTime = new Date().getTime();

    //控制按钮移动位置
    let angle = Math.round(MathUtil.GetAngle(this.currentMoveVec2.y - this.startMoveVec2.y, this.currentMoveVec2.x - this.startMoveVec2.x));
    let teamType2 = BattleManager.Instance.currentCharacter.teamType2;
    angle = BattleGlobal.AngleHandle(-angle);
    let rockerSpeedVo = DataManager.Instance.rockerSpeeds[angle];
    if (!rockerSpeedVo) {
      //console.log('rockerSpeedVo不存在!' + '===' + angle)
      return;
    }

    let cameraPos = this.newCameraWorldPosition;
    let speed: number = 4;
    let vx = cameraPos.x + ((teamType2 == TeamType2.Blue ? -1 : -1) * (rockerSpeedVo.x * 0.001) * speed);
    let vz = cameraPos.z + ((teamType2 == TeamType2.Blue ? -1 : -1) * (rockerSpeedVo.y * 0.001) * speed);
    // camera.setWorldPosition(vx, cameraPos.y, vz);
    this.newCameraWorldPosition.set(vx, cameraPos.y, vz);
    this.isMoveFlag = true;  //移动了

    this.startMoveVec2.set(this.currentMoveVec2.x, this.currentMoveVec2.y);
    UIMinimapManager.Instance.moveCameraUpdateKuangPos(this.camera);  //更新小地图框
  }

  private cameraPosTemp = new Vec3();
  update() {
    let currentCharacter = BattleManager.Instance.currentCharacter;
    if (!currentCharacter) {
      return;
    }
    if (currentCharacter.IsDeath) {  //死亡
      if (this.isMoveFlag) {
        this.camera.getWorldPosition(this.cameraPosTemp);
        this.cameraPosTemp.lerp(this.newCameraWorldPosition, 0.1);
        // this.camera.setWorldPosition(this.cameraPosTemp); // iro block
        BattleManager.Instance.SetCameraPosition(this.cameraPosTemp); // iro add
      }
    } else {
      UIMinimapManager.Instance.hideKuang();  //隐藏框
    }

  }

  public isShow() {
    return this.node.active;
  }

  /**
   * 触摸结束
   */
  private OnTouchEnd(e) {
    this.isMoveFlag = false;
    // UIMinimapManager.Instance.hideKuang();  //隐藏框
  }

  onDestroy() {
    this.node.off(Input.EventType.TOUCH_START, this.OnTouchStart, this);
    this.node.off(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
    this.node.off(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
    this.node.off(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);
  }

}
