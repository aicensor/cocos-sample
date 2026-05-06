
import { _decorator, Component, Node, Label, Sprite, Button, tween, macro, director, game } from 'cc';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { User } from '../../Models/User';
import { UserService } from '../../Services/UserService';
import { UIWindow } from '../Common/UIWindow';
import { DataManager } from '../../Managers/DataManager';
import { DataUtil } from '../../Utils/DataUtil';
import proto, { } from '../../../Proto/proto.js';
import { UICharacterDetail } from '../UICharacterDetail/UICharacterDetail';
import List from '../Common/ScrollView/List';
import { ListView } from '../Common/ListView/ListView';
import { MessageBox } from '../Common/MessageBox';
import { MessageItemBox } from '../Common/MessageItemBox';
import { ItemService } from '../../Services/ItemService';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { UIPromoteItem } from './UIPromoteItem';
import { Util } from '../../Utils/Util';
import { TipsManager } from '../TipsManager';
import { Constant } from '../../../../Scripts/Utils/Constant';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { TabView } from '../Common/TabView/TabView';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { ItemDefine } from '../../Data/ItemDefine';
const { ccclass, property } = _decorator;

@ccclass('UIPromote')
export class UIPromote extends UIWindow {

    @property(List)
    private bagList = null as unknown as List;
    @property(ListView)
    public listMain: ListView = null as unknown as ListView;

    @property(Label)
    public titleLabel = null as unknown as Label;
    @property(Label)
    public powerLabel = null as unknown as Label;
    @property(Sprite)
    public characterBodySprite = null as unknown as Sprite;
    @property(Label)
    public characterNameLabel = null as unknown as Label;
    @property(Sprite)
    public characterTypeSprite = null as unknown as Sprite;

    @property(Label)
    public characterLvLabel = null as unknown as Label;
    @property(Label)
    public characterExpLabel = null as unknown as Label;

    @property(Label)
    public attNameLabel = null as unknown as Label;
    @property(Label)
    public attLabel = null as unknown as Label;
    @property(Label)
    public attSpotLabel = null as unknown as Label;
    @property(Label)
    public attSpotShowLabel = null as unknown as Label;

    @property(Label)
    public defNameLabel = null as unknown as Label;
    @property(Label)
    public defLabel = null as unknown as Label;
    @property(Label)
    public defSpotLabel = null as unknown as Label;
    @property(Label)
    public defSpotShowLabel = null as unknown as Label;

    @property(Label)
    public hpNameLabel = null as unknown as Label;
    @property(Label)
    public hpLabel = null as unknown as Label;
    @property(Label)
    public hpSpotLabel = null as unknown as Label;
    @property(Label)
    public hpSpotShowLabel = null as unknown as Label;

    @property(Label)
    public criNameLabel = null as unknown as Label;
    @property(Label)
    public criLabel = null as unknown as Label;
    @property(Label)
    public criSpotLabel = null as unknown as Label;
    @property(Label)
    public criSpotShowLabel = null as unknown as Label;

    @property(Label)
    public resuNameLabel = null as unknown as Label;
    @property(Label)
    public resuLabel = null as unknown as Label;
    @property(Label)
    public resuSpotLabel = null as unknown as Label;
    @property(Label)
    public resuSpotShowLabel = null as unknown as Label;

    @property(Label)
    public speedNameLabel = null as unknown as Label;
    @property(Label)
    public speedLabel = null as unknown as Label;
    @property(Label)
    public speedSpotLabel = null as unknown as Label;
    @property(Label)
    public speedSpotShowLabel = null as unknown as Label;

    @property(Label)
    public huiHpNameLabel: Label = null as unknown as Label;
    @property(Label)
    public huiHpLabel: Label = null as unknown as Label;
    @property(Label)
    public huiHpSpotLabel: Label = null as unknown as Label;
    @property(Label)
    public huiHpSpotShowLabel: Label = null as unknown as Label;

    @property(Label)
    public cdNameLabel = null as unknown as Label;
    @property(Label)
    public cdLabel = null as unknown as Label;
    @property(Label)
    public cdSpotLabel = null as unknown as Label;
    @property(Label)
    public cdSpotShowLabel = null as unknown as Label;

    // @property(Node)
    // public mofuUnSelect = null as unknown as Node;
    // @property(Label)
    // public mofuUnSelectLabel = null as unknown as Label;
    // @property(Node)
    // public mofuSelect = null as unknown as Node;
    // @property(Label)
    // public mofuCountLabel = null as unknown as Label;
    // @property(Node)
    // public baoshiUnSelect = null as unknown as Node;
    // @property(Label)
    // public baoshiUnSelectLabel = null as unknown as Label;
    // @property(Node)
    // public baoshiSelect = null as unknown as Node;
    // @property(Sprite)
    // public baoshiSprite = null as unknown as Sprite;
    // @property(Label)
    // public baoshiCountLabel = null as unknown as Label;
    // @property(Node)
    // public protectUnSelect = null as unknown as Node;
    // @property(Label)
    // public protectUnSelectLabel = null as unknown as Label;
    // @property(Node)
    // public protectSelect = null as unknown as Node;
    // @property(Label)
    // public protectSelectLabel = null as unknown as Label;

    // @property(Label)
    // public pctLabel = null as unknown as Label;

    @property(Node)
    public promoteButton = null as unknown as Node;
    @property(Label)
    public promoteButtonLabel = null as unknown as Label;
    @property(Node)
    public mofuButton = null as unknown as Node;
    @property(Label)
    public mofuButtonLabel = null as unknown as Label;

    @property(Node)
    public InUseMark = null as unknown as Node;

    @property(Node)
    public TrialMark = null as unknown as Node;

    // @property(Node)
    // public promotePct = null as unknown as Node;

    @property(Label)
    public trialPromoteWarning:Label;

    public selectedIndex: number = -1;
    public baoshiItem: UIPromoteItem = null as unknown as UIPromoteItem;
    private baoshiCount: number = 0; //宝石剩余数量
    private mofuCount: number = 0; //魔符剩余数量
    private mofuActive: boolean = false; //魔符激活标记
    private bagItems: Array<proto.Message.INItem> = [];
    private liquidItems: Array<proto.Message.INItem> = [];
    private otherItems: Array<proto.Message.INItem> = [];

    private unLockHeroSpriteArray: any[] = [];
    private mPromoteCharacter: any = null;
    private mUnlockCharacters: any[] = [];
    private mSelectedUnlockCharacterId = -1;

    @property(Label)
    private mItemDescription: Label; 
    // ---end

    @property(TabView)
    private mTabView: TabView = null as unknown as TabView;
    private tabIndex = 0;

    onLoad() {
        this.mTabView.owner = this;
        this.listMain.owner = this;
        this.listMain.isAddScene = false;
            
    }

    onEnable() {
        EventManager.Instance.addListener(EventType.OnAttrPromoteInfo_UI, this.OnAttrPromoteInfo_UI, this);
        EventManager.Instance.addListener(EventType.ListView_OnItemSelected, this.OnItemSelected, this);
        EventManager.Instance.addListener(EventType.OnCharacterDetail_UI, this.OnCharacterDetail_UI, this);
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        EventManager.Instance.addListener(EventType.OnCharacterAttrRes, this.OnCharacterAttrResponse, this);

        this.selectedIndex = -1;
        if (this.baoshiItem && this.baoshiItem.owner) {
            this.baoshiItem.owner.SelectedItem = null;
        }
        
        this.mUnlockCharacters = [];
        let userCharacter = null;
        User.Instance.user.unLockCharacters.map((character)=> {
            if(character.cid != User.Instance.user.character?.cid)this.mUnlockCharacters.push(character);
            else userCharacter = character;
        })

        User.Instance.user.trialCharacters.map((character)=> {            
            if(character.cid != User.Instance.user.character?.cid)this.mUnlockCharacters.push(character);
            else userCharacter = character;
        })

        if(userCharacter){
            this.mUnlockCharacters.splice(0, 0, userCharacter);
            this.mPromoteCharacter = User.Instance.user.character;
        }
        this.mSelectedUnlockCharacterId = 0;

        UserService.Instance.SendCharacterAttrRequest(this.mUnlockCharacters[this.mSelectedUnlockCharacterId].cid);
        this.RefreshUI();
        // this.InitAttrPromote();
    }

    private OnCharacterAttrResponse (param: any){
        //console.log("===OnCharacterAttrResponse===" + JSON.stringify(param[0].character));

        this.mPromoteCharacter = param[0].character;
        this.InitAttrPromote();
    }

    //初始化属性数据
    public async InitAttrPromote() {
        //console.log("===InitAttrPromote===");
        
        this.characterBodySprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[this.mPromoteCharacter.cid].UpperBodyImg);
        this.characterNameLabel.string = DataManager.Instance.characters[this.mPromoteCharacter.cid].Name;
        this.showCharacterProperties();

        if(this.mUnlockCharacters[this.mSelectedUnlockCharacterId].duration && this.mUnlockCharacters[this.mSelectedUnlockCharacterId].duration > 0){
            this.TrialMark.active = true;
            this.trialPromoteWarning.node.active = true;
        }else{
            this.TrialMark.active = false;
            this.trialPromoteWarning.node.active = false;
        }

        if (this.mUnlockCharacters[this.mSelectedUnlockCharacterId].cid == User.Instance.user.character.cid ) {
            // this.InUseMark.active = true;
        } else {
            // this.InUseMark.active = false;
        }

        UIManager.Instance.Close("UILoading");

        // let user = this.mPromoteCharacter;
        // this.UpdateAttrPromote(user, 0, "");
        
        // this.characterBodySprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[user.character?.cid].UpperBodyImg2);
        // this.characterNameLabel.string = DataManager.Instance.characters[user.character?.cid].Name;
        // //角色类型1战士 2法师 3射手 4刺客
        // let characterType = DataManager.Instance.characters[user.character?.cid].Type;
        
        // let characterTypeIcon = 'zhanShiIcon';
        // if (characterType == 2) {
        //     characterTypeIcon = 'defendIcon';
        // } else if (characterType == 3) {
        //     characterTypeIcon = 'faShiIcon';
        // }
        // this.characterTypeSprite.spriteFrame = LoadResUtil.getPictures(characterTypeIcon);
    }

    public async showCharacterProperties() {
        this.powerLabel.string = UserService.Instance.numformat(this.mPromoteCharacter.cPower);
        this.characterLvLabel.string = (this.mPromoteCharacter?.level || 0) + 'A';
        this.characterExpLabel.string = 'AA ' + (this.mPromoteCharacter?.exp || 0) + '/' + (this.mPromoteCharacter?.levelExp || 0);
        this.attLabel.string = '' + UserService.Instance.numformat(this.mPromoteCharacter.att);
        this.attSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.attSpot || 0);
        this.defLabel.string = '' + UserService.Instance.numformat(this.mPromoteCharacter.def);
        this.defSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.defSpot || 0);
        this.hpLabel.string = '' + UserService.Instance.numformat(this.mPromoteCharacter.hp);
        this.hpSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.hpSpot || 0);
        this.criLabel.string = Util.toFixed(this.mPromoteCharacter.cri, 1) + "%";
        this.criSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.criSpot || 0);
        this.resuLabel.string = Util.toFixed(this.mPromoteCharacter.resu, 1) + "%";
        this.resuSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.resuSpot || 0);
        this.speedLabel.string = Util.toFixed((this.mPromoteCharacter.speed || 0), 1) + "%";
        this.speedSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.speedSpot || 0);
        this.cdLabel.string = Util.toFixed(this.mPromoteCharacter.cd, 1) + "%";
        this.cdSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.cdSpot || 0);
        this.huiHpLabel.string = Util.toFixed(this.mPromoteCharacter.huiHp, 1) + "%";
        this.huiHpSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.huiHpSpot || 0);
    }

    // added by vincent at 23/10/2025
    public nextHero() {
        this.mSelectedUnlockCharacterId++;
        if(this.mSelectedUnlockCharacterId >= this.mUnlockCharacters.length) this.mSelectedUnlockCharacterId = 0;
        UIManager.Instance.show("UILoading");
        //console.log("===next Hero===" + this.mSelectedUnlockCharacterId + " : " + this.mUnlockCharacters[this.mSelectedUnlockCharacterId].cid);
        UserService.Instance.SendCharacterAttrRequest(this.mUnlockCharacters[this.mSelectedUnlockCharacterId].cid);
    }

    public prevHero() {
        this.mSelectedUnlockCharacterId--;
        if(this.mSelectedUnlockCharacterId < 0) this.mSelectedUnlockCharacterId = this.mUnlockCharacters.length - 1;
        UIManager.Instance.show("UILoading");
        //console.log("===prev Hero===" + this.mSelectedUnlockCharacterId + " : " + this.mUnlockCharacters[this.mSelectedUnlockCharacterId].cid);
        UserService.Instance.SendCharacterAttrRequest(this.mUnlockCharacters[this.mSelectedUnlockCharacterId].cid);
    }

    /**
     * 点击强化
     */
     public async OnClickPromoteButton() {
        if (this.isCoolingDown) {
            //console.log('OnClickPromoteButton cd =====')
            return;
        }

        if( this.tabIndex !== 0 ) {
            TipsManager.Instance.showTips("AAAAAA AAAA AAAA.");
            return;
        }

        // 设置冷却状态
        this.isCoolingDown = true;
        // 启动一个计时器来控制冷却时间
        this.scheduleOnce(function() {
            this.isCoolingDown = false;
        }, 1);

        if (!this.baoshiItem || !this.baoshiItem.item || (this.baoshiItem.item && this.baoshiItem.item.count <= 0)) {
            MessageBox.Show("AAA AAA AAAAAA.", "AA");
            return;
        }
        this.unschedule(this.updatePowerLabel);
        this.AttrPromote(this.baoshiItem.define.ID, this.baoshiItem.define.Type);
    }

    /**
     * 请求属性提升
     */
     public AttrPromote(itemId: number, itemType: number): void {
        let attrPromoteType = -1;
        if (itemType == Constant.ItemType.ATTSTONE) {
            attrPromoteType = proto.Message.AttrPromoteType.Att;
        } else if (itemType == Constant.ItemType.DEFSTONE) {
            attrPromoteType = proto.Message.AttrPromoteType.Def;
        } else if (itemType == Constant.ItemType.HPSTONE) {
            attrPromoteType = proto.Message.AttrPromoteType.Hp;
        } else if (itemType == Constant.ItemType.CRISTONE) {
            attrPromoteType = proto.Message.AttrPromoteType.Cri;
        } else if (itemType == Constant.ItemType.RESUSTONE) {
            attrPromoteType = proto.Message.AttrPromoteType.Resu;
        } else if (itemType == Constant.ItemType.SPEEDSTONE) {
            attrPromoteType = proto.Message.AttrPromoteType.Speed;
        } else if (itemType == Constant.ItemType.CDSTONE) {
            attrPromoteType = proto.Message.AttrPromoteType.Cd;
        } else if (itemType == Constant.ItemType.HUIHPSTONE) {
            attrPromoteType = proto.Message.AttrPromoteType.HuiHp;
        }
        UIManager.Instance.show("UILoading");
        UserService.Instance.SendAttrPromote(itemId, attrPromoteType, this.mofuActive, this.mPromoteCharacter);
    }

    /**
     * 属性提升响应
     */
     private OnAttrPromoteInfo_UI(param: any) {
        let attrPromoteInfoResponse = param[0] as proto.Message.AttrPromoteInfoResponse;
        
        //console.log("===OnAttrPromoteInfo_UI===" + JSON.stringify(attrPromoteInfoResponse));
        let cPowerOld = this.mPromoteCharacter.cPower;
        //更新已选角色属性

        if( User.Instance.user.character?.cid  == attrPromoteInfoResponse.selectedCharacterId ) {
            User.Instance.UpdateAttrPromote (this.baoshiItem.define.Type, attrPromoteInfoResponse.spot, attrPromoteInfoResponse.attrValue, attrPromoteInfoResponse.cPower);
        }
        
        let cPowerNew = attrPromoteInfoResponse.cPower;
        this.baoshiCount--;
        // this.baoshiCountLabel.string = this.baoshiItem.item.count + '';
        if (this.baoshiCount <= 0 || this.baoshiItem.item.count <= 0) {
            this.selectedIndex = -1;
            this.baoshiItem.owner.SelectedItem = null;
            // this.pctLabel.string = 'AAA:0%';
            this.attSpotShowLabel.string = '';
            this.defSpotShowLabel.string = '';
            this.hpSpotShowLabel.string = '';
            this.criSpotShowLabel.string = '';
            this.resuSpotShowLabel.string = '';
            this.speedSpotShowLabel.string = '';
            this.cdSpotShowLabel.string = '';
            this.huiHpSpotShowLabel.string = '';
        }

        if (this.mofuActive) {
            this.mofuCount--;
        }
        if (this.mofuCount <= 0) {
            this.mofuActive = false;
            this.mofuButtonLabel.string = 'AAAA';
        }

        this.RefreshUI();
        let changePower = cPowerNew - cPowerOld;
        //刷新界面属性
        this.UpdateAttrPromote(changePower, attrPromoteInfoResponse.errormsg, this.baoshiItem.define.Type, attrPromoteInfoResponse.spot, attrPromoteInfoResponse.attrValue, attrPromoteInfoResponse.cPower);
        this.mPromoteCharacter.cPower = cPowerNew;
        
    }

    private UpdateAttrPromote(changePower: number, resultMsg: string, itemType?: number, spot?:number, attrValue?:number, cPower?:number) {
        //console.log("===UpdateAttrPromote==" + itemType + " : " + spot + " : " + attrValue + " : " + cPower);

        if( itemType !== undefined) {
            if (itemType == Constant.ItemType.ATTSTONE) {
                this.mPromoteCharacter.attSpot = spot;
                this.mPromoteCharacter.att = attrValue;
                this.attLabel.string = '' + attrValue;
                this.attSpotLabel.string = '+' + UserService.Instance.numformat(spot || 0);
            } else if (itemType == Constant.ItemType.DEFSTONE) {
                this.mPromoteCharacter.defSpot = spot;
                this.mPromoteCharacter.def = attrValue;
                this.defLabel.string = '' + UserService.Instance.numformat(attrValue);
                this.defSpotLabel.string = '+' + UserService.Instance.numformat(spot || 0);
            } else if (itemType == Constant.ItemType.HPSTONE) {
                this.mPromoteCharacter.hpSpot = spot;
                this.mPromoteCharacter.hp = attrValue;
                this.hpLabel.string = '' + UserService.Instance.numformat(attrValue);
                this.hpSpotLabel.string = '+' + UserService.Instance.numformat(spot || 0);
            } else if (itemType == Constant.ItemType.CRISTONE) {
                this.mPromoteCharacter.criSpot = spot;
                this.mPromoteCharacter.cri = attrValue;

                this.criLabel.string = Util.toFixed(attrValue, 1) + "%";
                this.criSpotLabel.string = '+' + UserService.Instance.numformat(spot || 0);
            } else if (itemType == Constant.ItemType.RESUSTONE) {
                this.mPromoteCharacter.resuSpot = spot;
                this.mPromoteCharacter.resu = attrValue;

                this.resuLabel.string = Util.toFixed(attrValue, 1) + "%";
                this.resuSpotLabel.string = '+' + UserService.Instance.numformat(spot || 0);
            } else if (itemType == Constant.ItemType.SPEEDSTONE) {
                this.mPromoteCharacter.speedSpot = spot;
                this.mPromoteCharacter.speed = attrValue;

                this.speedLabel.string = Util.toFixed((attrValue || 0), 1) + "%";
                this.speedSpotLabel.string = '+' + UserService.Instance.numformat(spot || 0);
            } else if (itemType == Constant.ItemType.CDSTONE) {
                this.mPromoteCharacter.cdSpot = spot;
                this.mPromoteCharacter.cd = attrValue;

                this.cdLabel.string = Util.toFixed(attrValue, 1) + "%";
                this.cdSpotLabel.string = '+' + UserService.Instance.numformat(spot || 0);
            } else if (itemType == Constant.ItemType.HUIHPSTONE) {
                this.mPromoteCharacter.huiHpSpot = spot;
                this.mPromoteCharacter.huiHp = attrValue;
                this.huiHpLabel.string = Util.toFixed(attrValue, 1) + "%";
                this.huiHpSpotLabel.string = '+' + UserService.Instance.numformat(spot || 0);
            }
        } else {
            this.attLabel.string = '' + UserService.Instance.numformat(this.mPromoteCharacter.att);
            this.attSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.attSpot || 0);
            this.defLabel.string = '' + UserService.Instance.numformat(this.mPromoteCharacter.def);
            this.defSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.defSpot || 0);
            this.hpLabel.string = '' + UserService.Instance.numformat(this.mPromoteCharacter.hp);
            this.hpSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.hpSpot || 0);
            this.criLabel.string = Util.toFixed(this.mPromoteCharacter.cri, 1) + "%";
            this.criSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.criSpot || 0);
            this.resuLabel.string = Util.toFixed(this.mPromoteCharacter.resu, 1) + "%";
            this.resuSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.resuSpot || 0);
            this.speedLabel.string = Util.toFixed((this.mPromoteCharacter.speed || 0), 1) + "%";
            this.speedSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.speedSpot || 0);
            this.cdLabel.string = Util.toFixed(this.mPromoteCharacter.cd, 1) + "%";
            this.cdSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.cdSpot || 0);
            this.huiHpLabel.string = Util.toFixed(this.mPromoteCharacter.huiHp, 1) + "%";
            this.huiHpSpotLabel.string = '+' + UserService.Instance.numformat(this.mPromoteCharacter.huiHpSpot || 0);
        }
        
        this.resultMsg = resultMsg;
        if (changePower != 0) {
            this.startPowerAnimation(changePower, cPower);
        }else if(resultMsg){
            TipsManager.Instance.showSuccessTips(resultMsg);
        }
        // this.powerLabel.string = '' + UserService.Instance.numformat( this.mPromoteCharacter.cPower);
    }

    private ClearList(): void {
        this.listMain.RemoveAll();
    }


    /**
     * @date 05/11/2025
     * @description modified to get the list when tabindex is changed.
     * @Author vincent
     */
    public RefreshUI() {
        this.ClearList();
        let bagItemList = User.Instance.user.bag;
        this.bagItems = [];
        this.liquidItems = [];
        this.otherItems = [];
        for (let i = 0; i < bagItemList.length; i++) {
            let bagItem = bagItemList[i];
            if (bagItem.type >= Constant.ItemType.ATTSTONE && bagItem.type <= Constant.ItemType.HUIHPSTONE) {
                this.bagItems.push(bagItem);
            } else if (bagItem.type == Constant.ItemType.MOFU) {
                if(bagItem.itemId !== 29) {
                    this.bagItems.push(bagItem);
                }
                this.bagItems.push(bagItem);
            } else if(bagItem.type == Constant.ItemType.OTHER){
                if(bagItem.itemId !== 28) {
                    this.otherItems.push(bagItem);
                }
            } else {
                this.liquidItems.push(bagItem);
            }
        }

        //虚拟补满16个道具
        let itemLength = 16;
        if (this.bagItems.length > 16) {
            itemLength = 16 + ((this.bagItems.length - 16) / 4) * 4;
        }

        this.bagList.numItems = itemLength;
        this.bagList.scrollTo(0); 
        if(this.tabIndex == 1){
            this.mItemDescription.string = "";
            this.mItemDescription.node.active = false;
        }       
        
        this.UpdateSelectState();
    }

    public OnItemSelected(param: any) {
        this.attSpotShowLabel.string = '';
        this.defSpotShowLabel.string = '';
        this.hpSpotShowLabel.string = '';
        this.criSpotShowLabel.string = '';
        this.resuSpotShowLabel.string = '';
        this.speedSpotShowLabel.string = '';
        this.cdSpotShowLabel.string = '';
        this.huiHpSpotShowLabel.string = '';

        let baoshiItem = param[0] as UIPromoteItem;
        console.log('item selected : ', baoshiItem?.define?.ID);

        if (baoshiItem && (!baoshiItem.define || baoshiItem.define.Type == Constant.ItemType.MOFU)) {
            // this.baoshiSelect.active = false;
            // this.baoshiUnSelect.active = true;
            // this.pctLabel.string = 'AAA:0%';
            this.mItemDescription.string = '';
            this.promoteButton.active = false;
            return;
        }

        if (baoshiItem && baoshiItem.define.Type >= Constant.ItemType.ATTSTONE && baoshiItem.define.Type <= Constant.ItemType.HUIHPSTONE) {
            if(this.tabIndex !== 0) {
                this.promoteButton.active = false;
            } else {
                this.promoteButton.active = true;
            }

            this.baoshiItem = baoshiItem;

            this.mItemDescription.string = baoshiItem.define.Name + "\n" + baoshiItem.define.Description;
            this.mItemDescription.node.active = true;
        }else{           
            if(this.tabIndex == 1){
                if(baoshiItem){
                    let script = baoshiItem.getComponent(UIPromoteItem);
                    if(script){
                        this.mItemDescription.string = script.define.Name + "\n" + script.define.Description;
                    this.mItemDescription.node.active = true;
                    }
                }else {
                    this.mItemDescription.string = "";
                    this.mItemDescription.node.active = false;
                }
            }
            
        }

        if (!this.baoshiItem || !this.baoshiItem.item) {
            // this.baoshiSelect.active = false;
            // this.baoshiUnSelect.active = true;
            // this.pctLabel.string = 'AAA:0%';
            return;
        }

        if (this.baoshiItem.item.count <= 0) {
            // this.baoshiSelect.active = false;
            // this.baoshiUnSelect.active = true;
            // this.pctLabel.string = 'AAA:0%';
            return;
        }

        let spot: number = 0;
        let itemType = this.baoshiItem.item.type;

        if (itemType == Constant.ItemType.ATTSTONE) {
            spot = User.Instance.user.character?.attSpot as number;
            this.attSpotShowLabel.string = '+' + this.baoshiItem.define.Spot;
        } else if (itemType == Constant.ItemType.DEFSTONE) {
            spot = User.Instance.user.character?.defSpot as number;
            this.defSpotShowLabel.string = '+' + this.baoshiItem.define.Spot;
        } else if (itemType == Constant.ItemType.HPSTONE) {
            spot = User.Instance.user.character?.hpSpot as number;
            this.hpSpotShowLabel.string = '+' + this.baoshiItem.define.Spot;
        } else if (itemType == Constant.ItemType.CRISTONE) {
            spot = User.Instance.user.character?.criSpot as number;
            this.criSpotShowLabel.string = '+' + this.baoshiItem.define.Spot;
        } else if (itemType == Constant.ItemType.RESUSTONE) {
            spot = User.Instance.user.character?.resuSpot as number;
            this.resuSpotShowLabel.string = '+' + this.baoshiItem.define.Spot;
        } else if (itemType == Constant.ItemType.SPEEDSTONE) {
            spot = User.Instance.user.character?.speedSpot as number;
            this.speedSpotShowLabel.string = '+' + this.baoshiItem.define.Spot;
        } else if (itemType == Constant.ItemType.CDSTONE) {
            spot = User.Instance.user.character?.cdSpot as number;
            this.cdSpotShowLabel.string = '+' + this.baoshiItem.define.Spot;
        } else if (itemType == Constant.ItemType.HUIHPSTONE) {
            spot = User.Instance.user.character?.huiHpSpot as number;
            this.huiHpSpotShowLabel.string = '+' + this.baoshiItem.define.Spot;
        } else {
            // this.baoshiSelect.active = false;
            // this.baoshiUnSelect.active = true;
            // this.pctLabel.string = 'AAA:0%';
            return;
        }

        this.baoshiCount = this.baoshiItem.item.count;
        // this.baoshiSelect.active = true;
        // this.baoshiUnSelect.active = false;
        // this.baoshiCountLabel.string = this.baoshiItem.item.count + '';
        // this.baoshiSprite.spriteFrame = LoadResUtil.getPictures(this.baoshiItem.define.Icon1);

        let addAttrDefine = DataUtil.queryObjAddAttrByType(proto.Message.AddAttrType.GEM, spot);
        if (addAttrDefine) {
            // this.pctLabel.string = 'AAA:' + addAttrDefine.Probability + '%';
        }
        this.UpdateSelectState();
        
    }

    /**
    * 强化背包列表渲染
    * @param node
    * @param index 
    */
    async OnBagListRender(node: Node, index: number) {
        let uiPromoteItem = node.getComponent(UIPromoteItem);
        uiPromoteItem.item = null;
        this.listMain.AddItem(node, uiPromoteItem as ListViewItem);
        if( this.tabIndex == 0) {
            await uiPromoteItem?.SetItemInfo(this.bagItems[index], index == this.selectedIndex, index, this);
        } else if( this.tabIndex == 1 ){
            await uiPromoteItem?.SetItemInfo(this.liquidItems[index], index == this.selectedIndex, index, this);
        } else if( this.tabIndex == 2) {
            await uiPromoteItem?.SetItemInfo(this.otherItems[index], index == this.selectedIndex, index, this);
        }

        if (uiPromoteItem.define && uiPromoteItem.item && uiPromoteItem.define.Type == Constant.ItemType.MOFU) {
            this.mofuCount = uiPromoteItem.item.count;
            // this.mofuCountLabel.string = this.mofuCount + '';
            this.UpdateSelectState();
        }
    }

    public OnCharacterDetail_UI(param: any) {
        this.mPromoteCharacter = param[0].user;
        this.InitAttrPromote();
    }    


    

    private resultMsg: string = '';
    private totalPower: number = 0;//最终总战力
    private updatePower: number = 0;//当前叠加的战力
    private changePower: number = 0;//每帧增加的战力
    private startTime: number = 0;//开始时间

    // 更新战力值并触发数字变化动画的函数  
    private startPowerAnimation(changePower: number, totalPower: number) {
        if (changePower > 0) {
            this.updatePower = totalPower - changePower;
        } else {
            this.updatePower = totalPower;
        }

        this.totalPower = totalPower;
        this.startTime = 0;
        this.changePower = changePower;

        // 调度一个函数来更新Label的文本 
        this.schedule(this.updatePowerLabel, 0, macro.REPEAT_FOREVER, 0);
    }

    // 更新Label文本的回调函数  
    private updatePowerLabel(dt: number) {
        //dt是0.0167
        this.startTime += 16.7;
        //每帧增加的战力
        //1秒的提升
        this.updatePower += (this.changePower / 15);
        this.powerLabel.string = Math.round(this.updatePower).toString();

        if (this.startTime >= 250) {
            this.powerLabel.string = UserService.Instance.numformat(this.totalPower);
            if (this.changePower > 0) {
                TipsManager.Instance.showSuccessTips(this.resultMsg + "\nAAAAA +" + this.changePower);
            } else {
                TipsManager.Instance.showTips(this.resultMsg + "\nAAAAA: " + this.changePower);
            }
            this.unschedule(this.updatePowerLabel);
        }
    }


    public UpdateSelectState() {
        // if (this.baoshiItem && this.baoshiItem.item && this.baoshiItem.item.count > 0 && this.selectedIndex >= 0 && this.baoshiCount > 0) {
        //     this.baoshiSelect.active = true;
        //     this.baoshiUnSelect.active = false;
        // } else {
        //     this.baoshiSelect.active = false;
        //     this.baoshiUnSelect.active = true;
        // }
        // if (this.mofuActive) {
        //     this.mofuSelect.active = true;
        //     this.mofuUnSelect.active = false;
        //     this.protectSelect.active = true;
        //     this.protectUnSelect.active = false;
        // } else {
        //     this.mofuSelect.active = false;
        //     this.mofuUnSelect.active = true;
        //     this.protectSelect.active = false;
        //     this.protectUnSelect.active = true;
        // }       
    }

    private isCoolingDown :boolean= false;

    

    

    /**
     * 点击激活保护/取消保护
     */
    public async OnClickMoFuButton() {
        if (this.mofuCount <= 0) {
            MessageBox.Show("AAAA AAAAA.", "AAAA");
            return;
        }
        this.mofuButtonLabel.string = 'AAAA';
        if (this.mofuActive) {
            this.mofuActive = false;
        } else {
            this.mofuActive = true;
            this.mofuButtonLabel.string = 'AAAA';
        }
        // this.mofuCountLabel.string = this.mofuCount + '';
        this.UpdateSelectState();
    }

    

    

    /**
     * 点击强化概率
     */
    public OnClickPromotePctButton() {
        // if (this.promotePct.active) {
        //     this.promotePct.active = false;
        // } else {
        //     this.promotePct.active = true;
        // }
    }

    onDestroy() {
        EventManager.Instance.removeAll(this);
        this.unscheduleAllCallbacks();
    }    

    private OnTabSelect(param: any) {
        let tabIndex = param[0];
        if (this.tabIndex == tabIndex) {
            return;
        }

        // //console.log("===OnTabSelect===");
        this.tabIndex = tabIndex;
        this.promoteButton.active = false;
        this.RefreshUI();
    }

}
