import { _decorator, Component, Node, ScrollView, Sprite, sys } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { ListView } from '../Common/ListView/ListView';
import List from '../Common/ScrollView/List';
import { UIHelpCategoryItem } from './UIHelpCategoryItem';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { UserService } from '../../Services/UserService';
import { UIManager } from 'db://assets/Scripts/UI/Common/UIManager';
const { ccclass, property } = _decorator;

@ccclass('UIHelp')
export class UIHelp extends UIWindow {

    @property(ListView)
    public categoryListMain: ListView = null as unknown as ListView;
    @property(List)
    public categoryList: List = null as unknown as List;

    private categoryItemList: any = [];

    // 
    private mSelectedTabIndex: number = -1 as unknown as number;

    @property(Sprite)
    private mContentSprite: Sprite = null as unknown as Sprite;

    protected onLoad(): void {
        
    }

    start() {

    }

    update(deltaTime: number) {
        
    }

    onEnable() {
        this.Init();
        EventManager.Instance.addListener(EventType.OnDownloadHelpImg, this.OnDownloadHelpImg, this);
    }


    Init() {
        // Get data form the localstorage
        let helpData = sys.localStorage.getItem(Constant.KEY_HELP);
        let helpDataList = [];
        if(helpData != null) helpDataList = JSON.parse(helpData);

        for (let i = 0; i < helpDataList.length; i++) {
            const element = helpDataList[i];
            this.categoryItemList.push(helpDataList[i].name);
        }

        this.categoryList.numItems = this.categoryItemList.length;

    }

    OnCategoryListRender(node: Node, index: number, dataList: any) {
        let uiCategoryItem = node.getComponent(UIHelpCategoryItem);
        this.categoryListMain.AddItem(node, uiCategoryItem as ListViewItem);
        uiCategoryItem?.setItemInfo(this.categoryItemList[index], index);
    }

    OnDownloadHelpImg(param: any) {
        let imgUrl = param[0];
        if(imgUrl) {
            UserService.Instance.downloadImage('help', imgUrl, this.mContentSprite);
            UIManager.Instance.Close("UILoading");
        }
    }

}


