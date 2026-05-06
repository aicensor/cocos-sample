import { UIWindow } from "../Common/UIWindow";
// import { _decorator, Node, Label, Sprite, Input, Button } from 'cc';
import { _decorator, Component, Node, director, Label, Sprite, SpriteFrame, Button, Input, Toggle, Color, EditBox, find, instantiate, Layout, Prefab, sys, UITransform, RichText } from 'cc';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { CharacterDefine } from '../../Data/CharacterDefine';
import proto from '../../../Proto/proto.js';
import { ListView } from '../Common/ListView/ListView';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { UserService } from "../../Services/UserService";
import { Util } from "../../Utils/Util";
import { SkillType } from "../Battle/enums/SkillType";
import { SkillDefine } from "../../Data/SkillDefine";
import { UISkillDescPanel } from "../SkillDescPanel/UISkillDescPanel";
import List from "../Common/ScrollView/List";
import { UIManager } from "../../../../Scripts/UI/Common/UIManager";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
import { UIHeroItem } from "./UIHeroItem";
import { UIMain } from "../UIMain";
import { LogUtil } from "../../Log/LogUtil";
import { TipsManager } from "../TipsManager";
import { SoundManager } from "../../../../Scripts/Sound/SoundManager";
import { MessageBox, MessageBoxType } from "../Common/MessageBox";
import { SoundDefine } from "../../../../Scripts/Sound/SoundDefine";
import { Constant } from "../../../../Scripts/Utils/Constant";
import { RoomService } from "../../Services/RoomService";
import { UIRoomJoiner } from "../Room/UIRoomJoiner";
import { MatchService } from "../../Services/MatchService";
import { UICharacterSelectItemInRoom } from "./UICharacterSelectItemInRoom";
const { ccclass, property } = _decorator;

@ccclass('UICharacterSelectInRoom')
export class UICharacterSelectInRoom extends UIWindow {
    @property(Label)
    public titleLabel = null as unknown as Label;
    @property(Label)
    public levelLabel = null as unknown as Label;
    @property(Label)
    public expLabel = null as unknown as Label;
    
    @property(Label)
    public powerLabel = null as unknown as Label;
    @property(Label)
    public characterNameLabel = null as unknown as Label;
    @property(Sprite)
    public characterTypeSprite = null as unknown as Sprite;
    
    @property(Label)
    public attNameLabel = null as unknown as Label;
    @property(Label)
    public attLabel = null as unknown as Label;
    @property(Label)
    public attSpotLabel = null as unknown as Label;
    @property(Label)
    public defNameLabel = null as unknown as Label;
    @property(Label)
    public defLabel = null as unknown as Label;
    @property(Label)
    public defSpotLabel = null as unknown as Label;
    @property(Label)
    public hpNameLabel = null as unknown as Label;
    @property(Label)
    public hpLabel = null as unknown as Label;
    @property(Label)
    public hpSpotLabel = null as unknown as Label;
    @property(Label)
    public criNameLabel = null as unknown as Label;
    @property(Label)
    public criLabel = null as unknown as Label;
    @property(Label)
    public criSpotLabel = null as unknown as Label;
    @property(Label)
    public resuNameLabel = null as unknown as Label;
    @property(Label)
    public resuLabel = null as unknown as Label;
    @property(Label)
    public resuSpotLabel = null as unknown as Label;
    @property(Label)
    public speedNameLabel = null as unknown as Label;
    @property(Label)
    public speedLabel = null as unknown as Label;
    @property(Label)
    public speedSpotLabel = null as unknown as Label;
    @property(Label)
    public huiHpNameLabel: Label = null;
    @property(Label)
    public huiHpLabel: Label = null;
    @property(Label)
    public huiHpSpotLabel: Label = null;
    @property(Label)
    public cdNameLabel = null as unknown as Label;
    @property(Label)
    public cdLabel = null as unknown as Label;
    @property(Label)
    public cdSpotLabel = null as unknown as Label;
    @property(Label)
    public skillTitleLabel = null as unknown as Label;
    @property([Sprite])
    public skillSpriteArr: Array<Sprite> = [];
    
    @property(Node)
    public switchButton = null as unknown as Node;
    
    @property(List)
    private characterList = null as unknown as List;
    @property(ListView)
    public listMain: ListView = null as unknown as ListView;
    
    @property(Node)
    private mMyTeamContent: Node;
    
    @property(Node)
    private mEnemyTeamContent: Node;
    
    @property(Node)
    private mJoinerItem: Node;
    
    private userId: number = 0;
    private clickedCid: number = 0;
    private selectedCid: number = 0;
    
    
    private ownCharacterList: Array<CharacterDefine> = [];
    // private attackCharacterList: Array<CharacterDefine> = [];
    // private defendCharacterList: Array<CharacterDefine> = [];
    // private assistCharacterList: Array<CharacterDefine> = [];
    
    private mHeroCount: number = 10;
    
    // private mContext: UIMain;
    
    
    private mNRoom: any;
    public static inviteTeamType = null as unknown as proto.Message.TeamType;
    private mPlayerNum = 0;
    private mMessageIdArray: [] = [];
    private mChatIdArray: any = [];
    public mChatDataList: any = [];
    public finishSelect: boolean = false;
    
    public selectedCharacterList: any = [];
    
    public teamType:any;
    private timer:any;
    
    public setType(type: any) {
        // this.node.children[0].active = false;
        // EventManager.Instance.addListener(EventType.OnSelectCharacterRes, this.OnSelectCharacterRes, this);
    }
    
    onLoad() {
        this.listMain.owner = this;
        this.listMain.isAddScene = false;
    }
    
    onEnable() {
        // EventManager.Instance.addListener(EventType.ListView_OnItemSelected, this.OnItemSelected, this);
        EventManager.Instance.addListener(EventType.OnClickListViewItem, this.OnClickItem, this);
        EventManager.Instance.addListener(EventType.OnDoubleClickListViewItem, this.OnDoubleClickItem, this);
        // EventManager.Instance.addListener(EventType.UICharacterSelect_list, this.start2, this);
        EventManager.Instance.addListener(EventType.OnSwitchCharacter, this.OnSwitchCharacter, this);
        EventManager.Instance.addListener(EventType.OnSelectCharacterRes, this.OnSelectCharacterRes, this);

        this.start2();
    }
    
    setContext(context: UIMain) {
        // this.mContext = context;
    }
    
    /**
     * 刷新UI
     */
    public start2() {
        console.log('UICharacter start2')
        EventManager.Instance.addListener(EventType.OnCharacterDetail_UI, this.OnCharacterDetailUI, this);
    
        let charactersMap = DataManager.Instance.characters;
        let unLockCharacters = User.Instance.user.unLockCharacters;
        let trialCharacters = User.Instance.user.trialCharacters;
    
        this.ownCharacterList = [];
    
        //
        // this.mAttackHeroListMain.RemoveAll();
        // this.mDefendHeroListMain.RemoveAll();
        // this.mAssistHeroListMain.RemoveAll();
        // this.attackCharacterList = [];
        // this.defendCharacterList = [];
        // this.assistCharacterList = [];
        // this.characterDefineList = [];
        // for (let id in charactersMap) {
        //     if (parseInt(id) > 1000) {
        //         continue;
        //     }
        //     let define = charactersMap[id];
        for (let i = 0; i < unLockCharacters.length; i++) {
            let unLockCharacter = unLockCharacters[i] as proto.Message.UnLockCharacter;
            // if (define.ID == unLockCharacter.cid) {  //已解锁
            let define = DataManager.Instance.characters[unLockCharacter.cid];
            if (define) {
                //console.log("===unLocker===" + define.Name);
                // define['duration'] = undefined;
                // if (define.Type == 1) {
                //     this.attackCharacterList.push(define);
                // } else if (define.Type == 2) {
                //     this.defendCharacterList.push(define);
                // } else if (define.Type == 3) {
                //     this.assistCharacterList.push(define);
                // }
                this.ownCharacterList.push(define);
                // }
            }
    
        }
    
        for (let i = 0; i < trialCharacters.length; i++) {
            let trialCharacter = trialCharacters[i] as proto.Message.NTrialCharacter;
            let define = DataManager.Instance.characters[trialCharacter.cid];
            if (define) {
                //console.log("===trial===" + define.Name);
                // if (define.ID == trialCharacter.cid) {
                // define['duration'] = trialCharacter.duration;  //已解锁
                // if (define.Type == 1) {
                //     this.attackCharacterList.push(define);
                // } else if (define.Type == 2) {
                //     this.defendCharacterList.push(define);
                // } else if (define.Type == 3) {
                //     this.assistCharacterList.push(define);
                // }
                this.ownCharacterList.push(define);
                // }     
            }
        }
    
        // }
        this.characterList.numItems = this.ownCharacterList.length;
        let cid = User.Instance.user.character.cid;
    
        let scrollPoint = cid <= 2 ? 0 : cid - 1;
        this.characterList.scrollTo(scrollPoint);
    
        // this.attackCharacterList.sort((a, b) => {
        //     return b.IsNew - a.IsNew;
        // });
    
        // this.defendCharacterList.sort((a, b) => {
        //     return b.IsNew - a.IsNew;
        // });
    
        // this.assistCharacterList.sort((a, b) => {
        //     return b.IsNew - a.IsNew;
        // });
    
        // this.mAttackHeroList.numItems = this.attackCharacterList.length;
        // this.mAttackHeroCountLabel.string = this.attackCharacterList.length + "";
    
        // this.mDefendHeroList.numItems = this.defendCharacterList.length;
        // this.mDefendHeroCountLabel.string = this.defendCharacterList.length + "";
    
        // this.mAssistHeroList.numItems = this.assistCharacterList.length;
        // this.mAssistHeroCountLabel.string = this.assistCharacterList.length + "";
    }
    
    private OnClickItem(cid: number) {
        if (this.finishSelect) return;
        if (cid) {
            let canClick = true;
            for (let id = 0; id < this.selectedCharacterList.length; id++) {
                if (cid == this.selectedCharacterList[id]) {
                    canClick = false;
                }
            }
            if (canClick) {
                this.SendCharacterDetail(cid);
                MatchService.Instance.SendClickCharacter(cid);
            }
        }

    }
    
    private OnDoubleClickItem(cid: number) {
        if (this.finishSelect) return;    
        this.SwitchCharacter();
    }
    
    public OnSelectCharacterRes(param: any) {
        let response = param[0];
        console.log('select character response, userId : ', response.userId, ' cid : ', response.cid, ' type : ', response.type);
        let userId = response.userId;
        let cid = response.cid;
        let type = response.type;
        // for (let index = 0; index < this.mPlayerNum; index++) {
        //     this.mMyTeamContent.getCh
    
        // }
    
        if (userId == User.Instance.user.id) {
            if (type == Constant.SelectType.Select) {
                this.finishSelect = true;
                this.switchButton.active = false;
                this.selectedCid = cid;
            }
        }
        for (let i = 0; i < this.mPlayerNum; i++) {
            let item = this.mMyTeamContent.children[i];
            let mustAdd = false;
            if (item == null) {
                continue;
            }
            let script = item.getComponent(UIRoomJoiner);
            if (script.mRoomUser.userId == userId) {
                script.setTopBarCharacter(cid, type);
                if (type == Constant.SelectType.Select && this.teamType == 'my') {    // finish select
                    this.selectedCharacterList.push(cid);
                    // this.characterList.scrollTo(0);
                    // this.ownCharacterList = [];

                    // EventManager.Instance.dispatch(EventType.UICharacterSelect_list);
                    this.start2();
                }
            }
    
            // let nUser = this.mNRoom.my[i];
            // if (!nUser || !nUser.user) {
            //     script.doEmpty(this.mNRoom.type);
            // } else {
            //     script.mCountDown = 30;
            //     script.setTopbarUser(this.mNRoom.type, nUser, true, isFull);
            // if (mustAdd) this.mMyTeamContent.addChild(item);
        }
        for (let i = 0; i < this.mPlayerNum; i++) {
            let item = this.mEnemyTeamContent.children[i];
            let mustAdd = false;
            if (item == null) {
                continue;
            }
            let script = item.getComponent(UIRoomJoiner);
            if (script.mRoomUser.userId == userId) {
                script.setTopBarCharacter(cid, type);
                if (type == Constant.SelectType.Select && this.teamType == 'enemy') {    // finish select
                    this.selectedCharacterList.push(cid);
                    // EventManager.Instance.dispatch(EventType.UICharacterSelect_list);
                    // this.characterList.scrollTo(0);
                    // this.ownCharacterList = [];

                    this.start2();
                }
            }
    
            // let nUser = this.mNRoom.my[i];
            // if (!nUser || !nUser.user) {
            //     script.doEmpty(this.mNRoom.type);
            // } else {
            //     script.mCountDown = 30;
            //     script.setTopbarUser(this.mNRoom.type, nUser, true, isFull);
            // if (mustAdd) this.mMyTeamContent.addChild(item);
        }
    }
    
    /**
     * 打开自己的英雄详情页
     * @param userId  用户id 
     * @param tCharacterId  角色配置id
     */
    public SendCharacterDetail(tCharacterId: number) {
        this.userId = User.Instance.user.id;
    
        UserService.Instance.SendCharacterDetail(this.userId, tCharacterId);
        if (!this.finishSelect) {
            this.switchButton.active = true;
            this.switchButton.getComponent(Sprite).grayscale = false;
            this.switchButton.getChildByName('Label').getComponent(Label).string = 'A A';
            this.switchButton.getComponent(Button).interactable = true;
        } else {
            this.switchButton.getComponent(Sprite).grayscale = true;
            this.switchButton.getChildByName('Label').getComponent(Label).string = 'AAA';
            this.switchButton.getComponent(Button).interactable = false;
            this.OnCharacterDetailUI(null);
        }
    }
    
    public async OnCharacterDetailUI(param: any) {
        let user;
        if (param == null) {
            user = User.Instance.user;
        } else {
            let response = param[0] as proto.Message.CharacterDetailResponse;
            user = response.user as proto.Message.NUser;
            //console.log("======response", param[0]);
        }
        console.log("======OnCharacterDetail_UI===", JSON.stringify(user));
        this.levelLabel.string = (user.character?.level || 0) + "A";
        this.expLabel.string = 'AA ' + (user.character?.exp || 0) + '/' + (user.character?.levelExp || 0);
        this.attLabel.string = '' + UserService.Instance.numformat(user.character?.att);
        this.attSpotLabel.string = '+' + UserService.Instance.numformat(user.character?.attSpot || 0);
        this.defLabel.string = '' + UserService.Instance.numformat(user.character?.def);
        this.defSpotLabel.string = '+' + UserService.Instance.numformat(user.character?.defSpot || 0);
        this.hpLabel.string = '' + UserService.Instance.numformat(user.character?.hp);
        this.hpSpotLabel.string = '+' + UserService.Instance.numformat(user.character?.hpSpot || 0);
        this.criLabel.string = Util.toFixed(user.character?.cri, 1) + "%";
        this.criSpotLabel.string = '+' + UserService.Instance.numformat(user.character?.criSpot || 0);
        this.resuLabel.string = Util.toFixed(user.character?.resu, 1) + "%";
        this.resuSpotLabel.string = '+' + UserService.Instance.numformat(user.character?.resuSpot || 0);
        this.speedLabel.string = Util.toFixed((user.character?.speed || 0), 1) + "%";
        this.speedSpotLabel.string = '+' + UserService.Instance.numformat(user.character?.speedSpot || 0);
        this.cdLabel.string = Util.toFixed(user.character?.cd, 1) + "%";
        this.cdSpotLabel.string = '+' + UserService.Instance.numformat(user.character?.cdSpot || 0);
        this.huiHpLabel.string = Util.toFixed(user.character?.huiHp, 1) + "%";
        this.huiHpSpotLabel.string = '+' + UserService.Instance.numformat(user.character?.huiHpSpot || 0);
    
        this.powerLabel.string = UserService.Instance.numformat(user.character?.cPower);
        this.characterNameLabel.string = DataManager.Instance.characters[user.character?.cid]?.Name;
    
        this.characterTypeSprite.spriteFrame = LoadResUtil.getCharacterTypePicture(DataManager.Instance.characters[user.character?.cid].Type);
    
        let skillMap = DataManager.Instance.skills[user.character?.cid];
    
        let index = 0;
        for (var skillId in skillMap) {
            let define = skillMap[skillId];
            if (!define.Type || define.Type.toString() == SkillType[SkillType.Normal]) {
                continue;
            }
            let sprite = this.skillSpriteArr[index];
            sprite.spriteFrame = LoadResUtil.getPictures(define.Icon);
    
            sprite.node.off(Input.EventType.TOUCH_START);
            sprite.node.off(Input.EventType.TOUCH_END)
            sprite.node.off(Input.EventType.TOUCH_CANCEL)
    
            sprite.node.on(Input.EventType.TOUCH_START, this.OnTouchStart.bind(this, define), this);
            sprite.node.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this)
            sprite.node.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this)
    
            index++;
        }

        this.clickedCid = user.character.cid;
        this.listMain.items.forEach((item : UICharacterSelectItemInRoom) => {
            item.updateItemState();
        });
    }
    
    private async OnTouchStart(define: SkillDefine) {
        //console.log('OnTouchStart=' + define.Name)
        let uiSkillDescPanel = await UIManager.Instance.show("UISkillDescPanel", undefined, false) as UISkillDescPanel;
        if (uiSkillDescPanel) {
            uiSkillDescPanel.show(define, undefined, -80, 0);
        }
    }
    
    private OnTouchEnd() {
        UIManager.Instance.Close('UISkillDescPanel');
    }
    
    
    /**
    * 英雄列表渲染
    * @param node
    * @param index 
    */
    async OnCharacterListRender(node: Node, index: number) {
        // console.log('index : ', index);
        let item = node.getComponent(UICharacterSelectItemInRoom);
        // if (item.define == null) {
            this.listMain.AddItem(node, item as ListViewItem);
            await item?.SetItemInfo(this, this.ownCharacterList[index]);
            // this.selectedCharacterList.forEach(id => {
            //     if (id == this.ownCharacterList[index].ID && id != User.Instance.user.character.cid) {
            //         console.log('select id : ', id, 'index : ', index)
            //         item.setGray();
            //     } else {
            //         item.removeGray();
            //     }
            // });
        // }
    }
    
    /**
     * 切换英雄
     */
    private SwitchCharacter() : void {
        let characId = this.clickedCid;
        if (characId) {
            let canSelect = true;
            for (let id = 0; id < this.selectedCharacterList.length; id++) {
                if (characId == this.selectedCharacterList[id]) {
                    canSelect = false;
                    MessageBox.Show("AA AAAA AA AAAAAAA.");
                }
            }
            if (canSelect) {
                UserService.Instance.SendSwitchCharacter(characId);
            }
        } else {
            MessageBox.Show("AAA AAAAAA.");
            return;
        }
    }
    
    /**
    * 切换英雄响应
    */
    public OnSwitchCharacter(param: any): void {
        let response = param[0];
        console.log("===OnSwitchCharacter:{0} [{1}]", response.result, response.errormsg);
        if (response.result == Constant.Result.Success) {   //切换成功
            // LogUtil.log("切换成功");
            // MessageBox.Show(response.errormsg, "提示", MessageBoxType.Information);
            TipsManager.Instance.showTips('AAA');
            User.Instance.user.character = response.character;
            this.finishSelect = true;
            this.switchButton.active = false;
            this.selectedCid = response.character.cid;
            // EventManager.Instance.dispatch(EventType.OnUpdateNicknameSuccess_UI);
            // EventManager.Instance.dispatch(EventType.UICharacterSelect_list);
            EventManager.Instance.dispatch(EventType.OnSwitchCharacter_UI);
            // SoundManager.Instance.PlaySound(SoundDefine.SFX_Success);
            // if (this.mContext) this.mContext.showSelectHeroIcon();

            this.listMain.items.forEach((item : UICharacterSelectItemInRoom) => {
                item.updateItemState();
            });

            // this.SendCharacterDetail(response.character.cid);
        } else {
            MessageBox.Show(response.errormsg, "AA", MessageBoxType.Information);
        }
    }
    
    /**
     * 切换英雄成功响应
     */
    private OnSwitchCharacter_UI() {
        this.Close();
    }
    
    public async OnCloseClick1() {
        this.Close();
        if (User.Instance.user.newGuild == 0) {
            // await UIManager.Instance.show("UINewGuide2") as UINewGuide2; // Blocked by kky1106
            User.Instance.user.newGuild = 1;
        }
    }
    
    onDestroy() {
        clearInterval(this.timer);
        EventManager.Instance.removeAll(this);
    }
    
    OnCloseClick() {
        this.listMain.RemoveAll();
        EventManager.Instance.removeAll(this);
        UIManager.Instance.Close('UILoading');
        this.Close();
    }
    
    InitTechMode() {
        this.titleLabel.string = "";
    }
    
    SetUserCharacterState(response: any) {
        this.mNRoom = User.Instance.room;
        //console.log("===setRoomInfo===" + this.mNRoom.roomTypeId)
        let roomType = RoomService.Instance.getRoomType(this.mNRoom.roomTypeId);
        this.mNRoom.playerNum = roomType.playerNum;
        this.mNRoom.roomPrice = roomType.roomPrice;
        //console.log("===setRoomInfo 2===" + roomType.playerNum);
    
        //====AAAAAA===//
        this.mPlayerNum = roomType.playerNum / 2;
        // this.mMyTeamCount.string = this.mPlayerNum + "";
        // this.mEnemyCount.string = this.mPlayerNum + "";
        this.titleLabel.string = roomType.playerNum + "AA";
        // UserService.Instance.downloadImage("roomscore", "ic_room_score_" + roomType.roomPrice + ".png", this.mRoomScoreSprite);
        // this.mRoomNumber.string = UserService.Instance.numformat(this.mNRoom.roomId);
        //===//     
    
        // let spacingX = 170 - (30 * this.mPlayerNum);
        // this.mMyTeamContent.getComponent(Layout).spacingX = spacingX;
        // this.mEnemyTeamContent.getComponent(Layout).spacingX = spacingX;
    
        let totalPlayers = this.mNRoom.my.length + this.mNRoom.enemy.length;
        let isFull = totalPlayers == roomType.playerNum;
        //===AAAAA AAA===//
    
        for (let i = 0; i < this.mPlayerNum; i++) {
            let item = this.mMyTeamContent.children[i];
            let mustAdd = false;
            if (item == null) {
                item = instantiate(this.mJoinerItem);
                item.active = true;
                mustAdd = true;
            }
            let script = item.getComponent(UIRoomJoiner);
    
            let nUser = this.mNRoom.my[i];
            if (!nUser || !nUser.user) {
                script.doEmpty(this.mNRoom.type);
            } else {
                script.mCountDown = 30;
                script.setTopbarUser(this.mNRoom.type, nUser, true, isFull);
            }
            if (nUser.userId == User.Instance.user.id) {
                this.teamType = 'my';
                script.addAnimation();
            } 
            if (mustAdd) this.mMyTeamContent.addChild(item);
        }
        //===//
    
        for (let i = 0; i < this.mPlayerNum; i++) {
            let item = this.mEnemyTeamContent.children[i];
            let mustAdd = false;
            if (item == null) {
                item = instantiate(this.mJoinerItem);
                item.active = true;
                mustAdd = true;
            }
            let script = item.getComponent(UIRoomJoiner);
            let nUser = this.mNRoom.enemy[i];
            if (!nUser || !nUser.user) {
                script.doEmpty(this.mNRoom.type);
                script.setBlue();
            } else {
                script.mCountDown = 30;
                script.setTopbarUser(this.mNRoom.type, nUser, false, isFull);
            }
            if (nUser.userId == User.Instance.user.id) {
                this.teamType = 'enemy';
                script.addAnimation();
            }
    
            if (mustAdd) this.mEnemyTeamContent.addChild(item);
        }
        //===//
    
    }
    
    public startCountDown(remainTime : any) {
        if (this.timer != null) {
            clearInterval(this.timer);
        }
        this.timer = setInterval(() => {
            if (remainTime >= 0) {
                this.titleLabel.string = "AAAA\n" + remainTime + 'A';
                remainTime--;
            }
        }, 1000)
        // this.schedule(() => {
        //     if (remainTime >= 0) {
        //         this.titleLabel.string = "AAAA\n" + remainTime + 'A';
        //         remainTime--;
        //     }
        // }, 1);
    }
}