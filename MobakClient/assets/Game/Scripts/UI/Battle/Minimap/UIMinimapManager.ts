
import { _decorator, Component, Node, UITransform, Rect, instantiate, MeshRenderer, /*BoxCollider,*/ Vec3, Sprite, Vec2, input, Input, Graphics } from 'cc';
import { TeamType2 } from '../enums/TeamType2';
import { User } from '../../../Models/User';
import { CharacterManager } from '../Managers/CharacterManager';
import { MinimapBoxVo } from '../../../Vo/MinimapBoxVo';
import { UIMinimapCreature } from './UIMinimapCreature';
import { Creature } from '../Enities/Creature';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { MathUtil } from '../../../Utils/MathUtil';
import { PoolManager } from '../../../Managers/PoolManager';
import { UIMinimapEffectsManager } from './UIMinimapEffectsManager';
import { BattleManager } from '../Managers/BattleManager';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { NodeTipsManager } from '../../Common/NodeTipsManager';
import { WindosAni } from '../../Common/enums/WindosAni';
import { CreatureClickUI } from './CreatureClickUI';
const { ccclass, property } = _decorator;

@ccclass('UIMinimapManager')
export class UIMinimapManager extends Component {

    public static Instance:UIMinimapManager=null;
   
    @property(Node)
    private minimapBoundingBox:Node = null;
    @property(Node)
    private minimapCharacterPrfab:Node = null;   //角色
    @property(Node)
    private greatMonsterNode:Node = null;    //大怪
    @property(Node)
    private soldierNode:Node = null;    //小兵
    @property(Node)
    private naturalNode:Node = null;    //小兵
    // @property(Node)
    // private creepMonsterNode:Node = null;    //野怪
    // @property(Node)
    // private bossNode:Node = null;    //Boss
    // @property(Node)
    // private npcNode:Node = null;    //蓝队npc
    // private redNpcNode:Node = null;    //红队npc
    // @property(Node)
    // private blueNpcPosNode:Node = null;    //蓝队npc位置节点
    // @property(Node)
    // private redNpcPosNode:Node = null;    //红队npc位置节点
    @property(CreatureClickUI)
    private creatureClickUI:CreatureClickUI = null;
    @property(Node)
    private fytNode:Node = null;    //防御塔
    @property(Node)
    private shuiJinNode:Node = null;    //水晶
    @property(Sprite)
    private rectKuangSprite:Sprite = null; //移动框图片
    @property(Sprite)
    private mapSprite:Sprite = null; //小地图图片
    @property(Node)
    private callMonsterNode:Node = null;    //大怪

    @property(Node)
    private graphicNode: Node;

    private currentMoveVec2 = new Vec2();   //当前移动点位置
    private minimapBoxVo:MinimapBoxVo = null;


    public findPathStartPoint = null;
    public findPathEndPoint = null;

    onLoad () {
        UIMinimapManager.Instance=this;
        
        //BoxCollider 编辑器可用查看地图大小，在运行状态下不可用，因为是3D物理的库
        // let boxBgVec3 = new Vec3(32.64, 1, 119.68);//this.minimapBoundingBox.getComponent(BoxCollider).size;
        let boxBgVec3 = new Vec3(25, 1, 108);
        let minimapSize=this.node.getComponent(UITransform).contentSize;
        let kuangSize=this.rectKuangSprite.getComponent(UITransform).contentSize;
        this.minimapBoxVo=new MinimapBoxVo(boxBgVec3.x, boxBgVec3.z, this.minimapBoundingBox.worldPosition.x, 
            this.minimapBoundingBox.worldPosition.z, minimapSize.width, minimapSize.height, kuangSize.width, kuangSize.height);


        EventManager.Instance.addListener(EventType.OnCreatureClick,this.OnCreatureClick,this);
        this.mapSprite.node.on(Input.EventType.TOUCH_START, this.OnTouchStart, this);
        this.mapSprite.node.on(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this);
        this.mapSprite.node.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this);
        this.mapSprite.node.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this);

        this.hideKuang();  //隐藏框
    }
    /**
     * 生物点击消息响应
     */
    OnCreatureClick(param: any) {
        if(!this.creatureClickUI){
            return;
        }
        NodeTipsManager.Instance.openNodeTips(this.creatureClickUI.node, 2000, WindosAni.None, WindosAni.None, this.creatureClickUI, param);
    }

    Init () {       
        this.CreateMinimapCreature();
        // this.npcCreate();
    }

    /**
     * 创建小地图生物
     */
    CreateMinimapCreature(){
        //创建小地图角色
        let characterList = CharacterManager.Instance.characterList;
        this.minimapCharacterPrfab.active=true;
        for(let i=0;i<characterList.length;i++){
           let character = characterList[i];
             let minimapCharacterNode = instantiate(this.minimapCharacterPrfab);
             let uiMinimapCreature = minimapCharacterNode.getComponent(UIMinimapCreature);
             this.minimapCharacterPrfab.parent.addChild(minimapCharacterNode);
             uiMinimapCreature.SetItemInfo(character, this.minimapBoxVo);

             character.minimapCharacterNode = minimapCharacterNode;
        }
        this.minimapCharacterPrfab.active=false;
    }

    
    /**
     * 大怪更新时间
     * @param frameId 当前帧
     * @param frameCount 公告怪物出生帧
     * @param noticeMonstersParentNode 公告怪物父节点
     */
    public greatMonsterUpdateTime(frameId: number, frameCount:number, noticeMonstersParentNode:Node){
      let startFrameId = frameCount - BattleGlobal.greatMonsterTipsFrameCount;
      if(frameId >= startFrameId && frameId < frameCount){  
          if(frameId == startFrameId){  //播放粒子特效
            UIMinimapEffectsManager.Instance.playEffect(0, this.greatMonsterNode);
          }
           let syFrameCount = frameCount - frameId; //剩余帧
           let sySecond = MathUtil.frameToSecond(syFrameCount);  //剩余秒
 
           let uiMinimapCreature = this.greatMonsterNode.getComponent(UIMinimapCreature);
           uiMinimapCreature.updateTime(sySecond, this.minimapBoxVo);
           uiMinimapCreature.updatePos(noticeMonstersParentNode.worldPosition.x, noticeMonstersParentNode.worldPosition.z);
           uiMinimapCreature.show();
      }
    } 

    /**
     * 召唤怪创建
     */
    public callMonsterCreate(creature: Creature){
        UIMinimapEffectsManager.Instance.playEffect(0, this.callMonsterNode);
        let uiMinimapCreature = this.callMonsterNode.getComponent(UIMinimapCreature);
        uiMinimapCreature.SetItemInfo(creature, this.minimapBoxVo);
    }

    /**
     * 大怪创建
     * @param creature 创建的公告怪物
     */
    public greatMonsterCreate(creature: Creature){
        let uiMinimapCreature = this.greatMonsterNode.getComponent(UIMinimapCreature);
        uiMinimapCreature.updateTime(0, this.minimapBoxVo);
        uiMinimapCreature.SetItemInfo(creature, this.minimapBoxVo);
    }

    /**
     * 小兵创建
     * @param creature 
     */
    public soldierCreate(creature: Creature){
        this.soldierNode.active = true;
        let soldierNode = instantiate(this.soldierNode);
        let uiMinimapCreature = soldierNode.getComponent(UIMinimapCreature);
        uiMinimapCreature.SetItemInfo(creature, this.minimapBoxVo);
        this.soldierNode.parent.addChild(soldierNode);
        this.soldierNode.active = false;
    }

    /**
     * 防御塔创建
     * @param creature 
     */
     public FytCreate(creature: Creature){
        this.fytNode.active = true;
        let fytNode = instantiate(this.fytNode);
        let uiMinimapCreature = fytNode.getComponent(UIMinimapCreature);
        uiMinimapCreature.SetItemInfo(creature, this.minimapBoxVo);
        this.fytNode.parent.addChild(fytNode);
        this.fytNode.active = false;
    }

    /**
     * 水晶创建
     * @param creature 
     */
    public ShuiJinCreate(creature: Creature){
        this.shuiJinNode.active = true;
        let shuiJinNode = instantiate(this.shuiJinNode);
        let uiMinimapCreature = shuiJinNode.getComponent(UIMinimapCreature);
        uiMinimapCreature.SetItemInfo(creature, this.minimapBoxVo);
        this.shuiJinNode.parent.addChild(shuiJinNode);
        this.shuiJinNode.active = false;
    }

    public naturalCreate(creature: Creature){
        this.naturalNode.active = true;
        let naturalNode = instantiate(this.naturalNode);
        let uiMinimapCreature = naturalNode.getComponent(UIMinimapCreature);
        uiMinimapCreature.SetItemInfo(creature, this.minimapBoxVo);
        this.naturalNode.parent.addChild(naturalNode);
        this.naturalNode.active = false;
    }


    /**
     * 野怪创建
     * @param creature 
     */
    // public creepMonsterCreate(creature: Creature){
    //     this.creepMonsterNode.active = true;
    //     let creepMonsterNode = instantiate(this.creepMonsterNode);
    //     let uiMinimapCreature = creepMonsterNode.getComponent(UIMinimapCreature);
    //     uiMinimapCreature.SetItemInfo(creature, this.minimapBoxVo);
    //     this.creepMonsterNode.parent.addChild(creepMonsterNode);
    //     this.creepMonsterNode.active = false;
    // }

    /**
     * Boss创建
     * @param creature 
     */
    // public bossCreate(creature: Creature){
    //     this.bossNode.active = true;
    //     let bossNode = instantiate(this.bossNode);
    //     let uiMinimapCreature = bossNode.getComponent(UIMinimapCreature);
    //     uiMinimapCreature.SetItemInfo(creature, this.minimapBoxVo);
    //     this.bossNode.parent.addChild(bossNode);
    //     this.bossNode.active = false;
    // }
    
    /**
     * npc创建
     */
    // private npcCreate(){
    //     //蓝队npc
    //     let blueNpcCreature = this.npcNode.getComponent(UIMinimapCreature);
    //     blueNpcCreature.minimapBoxVo = this.minimapBoxVo;
    //     blueNpcCreature.updatePos(this.blueNpcPosNode.worldPosition.x, this.blueNpcPosNode.worldPosition.z);
    //     blueNpcCreature.show();

    //     //红队npc
    //     let redNpcCreature = this.redNpcNode.getComponent(UIMinimapCreature);
    //     redNpcCreature.minimapBoxVo = this.minimapBoxVo;
    //     redNpcCreature.updatePos(this.redNpcPosNode.worldPosition.x, this.redNpcPosNode.worldPosition.z);
    //     redNpcCreature.show();
    // }


    /**
     * 角色命令播放特效
     */
    public characterMingLingPlayEffect(index:number){
        let characterList = CharacterManager.Instance.characterList;
        for(let i=0;i<characterList.length;i++){
           let character = characterList[i];
           if(BattleManager.Instance.currentCharacter.entityId == character.entityId && character.minimapCharacterNode){
             UIMinimapEffectsManager.Instance.playEffect(index, character.minimapCharacterNode);
             break;
           }
        }
    }

    /**
     * 触摸开始
     */
    private OnTouchStart(e) {
        e.getUIStartLocation(this.currentMoveVec2);  //开始移动点
        this.isEndFlag = false;
        BattleManager.Instance.camera.getWorldPosition(this.newCameraWorldPosition);
        this.updateMinimapKuangMovePos();
    }

    /**
     * 触摸移动
     */
    public OnTouchMove(e){
        e.getUILocation(this.currentMoveVec2);   //当前移动点
        this.isEndFlag = false;
        this.updateMinimapKuangMovePos(true);
    }

    private newCameraWorldPosition:Vec3 = new Vec3();
    public isEndFlag = true;  //是否结束点击
    /**
     * 更新小地图框移动镜头位置
     */
    private updateMinimapKuangMovePos(isTouchMove:boolean = false){
        BattleManager.Instance.isLookAtCharacterFlag = false;
        // this.rectKuangSprite.node.active = true;
        // if(isTouchMove && !this.judgeKuangIsInMinimap()){ //不在小地图中
        //     return;
        // }
        this.rectKuangSprite.node.setWorldPosition(this.currentMoveVec2.x,  this.currentMoveVec2.y, this.rectKuangSprite.node.worldPosition.z);
        let pos = this.rectKuangSprite.node.position;
        // console.log('updateMinimapKuangMovePos pos=', pos, this.minimapBoxVo.minimapWidth, this.minimapBoxVo.minimapHeight)
        //获取触摸点在小地图的比例
        // let pivoX = (BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue ? -1 : 1) * (pos.y / (this.minimapBoxVo.minimapHeight)); 
        let pivoX = -(pos.y / (this.minimapBoxVo.minimapHeight)); 
        let pivoY = -(pos.x / (this.minimapBoxVo.minimapWidth)); 
        
        //获取镜头实际位置
        let x = pivoX * this.minimapBoxVo.width  + this.minimapBoxVo.x + BattleManager.Instance.cameraDisOffset.x;
        let z = pivoY * this.minimapBoxVo.height  + this.minimapBoxVo.z + BattleManager.Instance.cameraDisOffset.z;

        this.newCameraWorldPosition.set(x, this.newCameraWorldPosition.y, z);


        // console.log('updateMinimapKuangMovePos pos=', BattleManager.Instance.camera.worldPosition)
    }

    /**
     * 触摸结束
     */
    //  private OnTouchEnd(e) {
    //     BattleManager.Instance.isLookAtCharacterFlag = true;
    //     this.isEndFlag = true;
    //     this.hideKuang();  //隐藏框
    // }

    // iro add
    private lastTapTime = 0;
    private readonly doubleTapThreshold = 300; // milliseconds for double click detection
    private singleClickTimer: any;
    // iro end

    private OnTouchEnd(e) {

        BattleManager.Instance.isLookAtCharacterFlag = true;
        this.isEndFlag = true;
        this.hideKuang();  //隐藏框


        // iro add
        // const now = Date.now();
        // if (now - this.lastTapTime < this.doubleTapThreshold) {
        //     this.doubleClick();
        //     this.lastTapTime = 0; // reset after double tap
        // } else {
        //     // this.owner.ClearAllSelect();
        //     // this.OnPointerClick();
        //     this.lastTapTime = now;
        //     // let this_ = this;
        //     // this.singleClickTimer = setTimeout(this_.singleClick, this.doubleTapThreshold);
        //     this.singleClick();
        // }
        //iro end
    }

    // iro add
    // doubleClick() {
    //     // clearTimeout(this.singleClickTimer);
    //     // console.log('double click minimap');
    //     console.log('clear find path start and end point');

    //     this.findPathEndPoint = null;
    //     this.findPathStartPoint = null;
    // }

    // singleClick() {
    //     // console.log('single click minimap');
    //     if (!this.findPathStartPoint) {
    //         this.findPathStartPoint = this.getWorldPosFromMinimap();
    //         console.log('set find path start point : ', this.findPathStartPoint);

    //         let minimapPos = this.getMinimapPos(this.findPathStartPoint);
    //         console.log('minimap point : ', minimapPos);

    //         const g = this.graphicNode.getComponent(Graphics);
    //         g.lineWidth = 10;
    //         g.fillColor.fromHEX('#ff0000');
    //         g.moveTo(0, 0);
    //         g.lineTo(minimapPos.x, minimapPos.y);
    //         // g.lineTo(0, -80);
    //         // g.lineTo(40, 0);
    //         // g.lineTo(0, 80);
    //         g.close();
    //         g.stroke();
    //         // g.fill();

    //     } else if(!this.findPathEndPoint) {
    //         this.findPathEndPoint = this.getWorldPosFromMinimap();
    //         console.log('set find path end point : ', this.findPathEndPoint);


    //     } else {
    //         console.log('clear find path start and end point');
    //         this.findPathEndPoint = null;
    //         this.findPathStartPoint = null;
    //     }
    // }

    // getWorldPosFromMinimap() : Vec3 {
    //     let worldPos = new Vec3();
    //     this.rectKuangSprite.node.setWorldPosition(this.currentMoveVec2.x,  this.currentMoveVec2.y, this.rectKuangSprite.node.worldPosition.z);
    //     let pos = this.rectKuangSprite.node.position;
    //     // console.log('updateMinimapKuangMovePos pos=', pos, this.minimapBoxVo.minimapWidth, this.minimapBoxVo.minimapHeight)
    //     //获取触摸点在小地图的比例
    //     // let pivoX = (BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue ? -1 : 1) * (pos.y / (this.minimapBoxVo.minimapHeight)); 
    //     let pivoX = -(pos.y / (this.minimapBoxVo.minimapHeight)); 
    //     let pivoY = -(pos.x / (this.minimapBoxVo.minimapWidth)); 
        
    //     //获取镜头实际位置
    //     let x = pivoX * this.minimapBoxVo.width  + this.minimapBoxVo.x + BattleManager.Instance.cameraDisOffset.x;
    //     let z = pivoY * this.minimapBoxVo.height  + this.minimapBoxVo.z + BattleManager.Instance.cameraDisOffset.z;

    //     worldPos.set(x, this.newCameraWorldPosition.y, z);
    //     return worldPos;
    // }

    // getMinimapPos(worldPos: Vec3) : Vec2{
    //     let minimapPos = new Vec2;
    //     //获取角色在包围盒的x、y位置
    //     let xWorldPos = worldPos.x;
    //     let zWorldPos = worldPos.z;
    //     let relaX = -(xWorldPos - this.minimapBoxVo.x) + this.minimapBoxVo.width / 2;
    //     let relaY = -(zWorldPos - this.minimapBoxVo.z) + this.minimapBoxVo.height / 2;

    //     //获取角色在包围盒的x、y比例
    //     let pivoX = relaX / this.minimapBoxVo.width;
    //     let pivoY = relaY / this.minimapBoxVo.height;

    //     // this.node.setPosition(this.minimapBoxVo.minimapWidth * pivoY - this.minimapBoxVo.minimapWidth / 2,
    //     //     this.minimapBoxVo.minimapHeight * pivoX - this.minimapBoxVo.minimapHeight / 2, this.node.position.z)
    //     minimapPos.set(this.minimapBoxVo.minimapWidth * pivoY - this.minimapBoxVo.minimapWidth / 2,
    //             this.minimapBoxVo.minimapHeight * pivoX - this.minimapBoxVo.minimapHeight / 2)
    //     return minimapPos;
    // }
    // iro end

    /**
     * 移动镜头更新框位置
     */
    public moveCameraUpdateKuangPos(cameraNode:Node){
        // this.rectKuangSprite.node.active = true;
        // let currentX = cameraNode.worldPosition.x - BattleManager.Instance.cameraDisOffset.x;
        // let currentZ = cameraNode.worldPosition.z - BattleManager.Instance.cameraDisOffset.z;
        // //获取镜头在包围盒的x、y位置
        // let relaX = -(currentX - this.minimapBoxVo.x) + this.minimapBoxVo.width / 2;
        // let relaY = -(currentZ - this.minimapBoxVo.z) + this.minimapBoxVo.height / 2;

        // //获取镜头在包围盒的x、y比例
        // let pivoX = relaX / this.minimapBoxVo.width;
        // let pivoY = relaY / this.minimapBoxVo.height;

        // this.rectKuangSprite.node.setPosition(this.minimapBoxVo.minimapWidth * pivoY - this.minimapBoxVo.minimapWidth / 2,
        //     this.minimapBoxVo.minimapHeight * pivoX - this.minimapBoxVo.minimapHeight / 2, this.node.position.z)
    }


    /**
     * 隐藏框
     */
    public hideKuang(){
        // this.rectKuangSprite.node.active = false;
    }
    
    /**
     * 判断框是否在小地图中
     */
    // public judgeKuangIsInMinimap() : boolean{
    //     let pos = this.rectKuangSprite.node.position;
    //     let flag:boolean = false;
    //     if((pos.x + (this.minimapBoxVo.kuangWidth / 2) > -this.minimapBoxVo.minimapWidth / 2) && 
    //        (pos.x + (this.minimapBoxVo.kuangWidth / 2) < this.minimapBoxVo.minimapWidth / 2) &&
    //        (pos.y + (this.minimapBoxVo.kuangHeight / 2) > -this.minimapBoxVo.minimapHeight / 2) && 
    //        (pos.y + (this.minimapBoxVo.kuangHeight / 2) < this.minimapBoxVo.minimapHeight / 2)){
    //         flag = true;
    //     }
    //     console.log('judgeKuangIsInMinimap' 
    //     +' 1='+(pos.x + (this.minimapBoxVo.kuangWidth / 2) > -this.minimapBoxVo.minimapWidth / 2)
    //     +'，2='+(pos.x + (this.minimapBoxVo.kuangWidth / 2) < this.minimapBoxVo.minimapWidth / 2)
    //     +'，3='+(pos.y + (this.minimapBoxVo.kuangHeight / 2) > -this.minimapBoxVo.minimapHeight / 2)
    //     +'，4='+(pos.y + (this.minimapBoxVo.kuangHeight / 2) < this.minimapBoxVo.minimapHeight / 2)
    //     +'，====posX='+pos.x+'，posY='+pos.y+'，kuangWidth='+this.minimapBoxVo.kuangWidth+'，kuangHeight='+this.minimapBoxVo.kuangHeight
    //     +'，minimapWidth='+this.minimapBoxVo.minimapWidth+'，minimapHeight='+this.minimapBoxVo.minimapHeight)
    //     return flag;
    // }

    private cameraPosTemp = new Vec3();
    update(dt: number) {
        if(!this.isEndFlag){
            let camera = BattleManager.Instance.camera;
            camera.getWorldPosition(this.cameraPosTemp);
            this.cameraPosTemp.lerp(this.newCameraWorldPosition, 0.1);
            // camera.setWorldPosition(this.cameraPosTemp); // iro block
            BattleManager.Instance.SetCameraPosition(this.cameraPosTemp); // iro add
        }
    }
}
