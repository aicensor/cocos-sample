
import { _decorator, Component, Node, Label, Prefab } from 'cc';
import { UIWindow } from '../../Common/UIWindow';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { User } from '../../../Models/User';
import List from '../../Common/ScrollView/List';
import { ListView } from '../../Common/ListView/ListView';
import { UIInputBox } from '../../Common/UIInputBox';
import { ListViewItem } from '../../Common/ListView/ListViewItem';
import { UIGameAchievementsItem } from './UIGameAchievementsItem';
import { CharacterManager } from '../Managers/CharacterManager';
import { TeamType2 } from '../enums/TeamType2';
import { Creature } from '../Enities/Creature';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { RoomService } from '../../../Services/RoomService';
import { BattleService } from '../../../Services/BattleService';
import { NetClientBattle } from '../../../Network/Battle/NetClientBattle';
import { DataManager } from '../../../Managers/DataManager';
import { UIGameSportsItemsItem } from './UIGameSportsItemsItem';
import { AchievementVo } from '../Vo/AchievementVo';
import { ShopItemDefine } from '../../../Data/ShopItemDefine';
import { BattleManager } from '../Managers/BattleManager';
import { Buff } from '../Models/Buff';
import { HashMap } from '../../../../../Scripts/Utils/HashMap';
const { ccclass, property } = _decorator;
/**
 * 竞技道具面板
 */
@ccclass('UIGameSportsItems')
export class UIGameSportsItems extends Component {

    
    // @property(List) 
    // private list = null as unknown as List;
    // @property(ListView)
    // public listMain:ListView=null as unknown as ListView;

    @property([UIGameSportsItemsItem])
    public uiGameSportsItemsItemList:Array<UIGameSportsItemsItem> = [];
    @property(Node)
    public tipsNode:Node;

    public selectedIndex:number=0;
    private uiGameSportsItemsItem:UIGameSportsItemsItem=null;
    public allSportsItemList = new Array<AchievementVo>();  //所有竞技道具列表


    onLoad () {
      //console.log('UIGameAchievements onLoad')
        // this.listMain.owner=this;
        // this.listMain.isAddScene=false;
        // EventManager.Instance.addListener(EventType.ListView_OnItemSelected,this.OnItemSelected,this);
        EventManager.Instance.addListener(EventType.OnSportsItemsChange, this.OnSportsItemsChange, this);

        this.ResetItmes();
    }


    private ResetItmes(){
      for(let i = 1; i < this.uiGameSportsItemsItemList.length; i++){
        let uiGameSportsItemsItem = this.uiGameSportsItemsItemList[i];
        uiGameSportsItemsItem.setStatus(false);
        // uiGameSportsItemsItem.node.active = false;
      }
    }

    // private OnItemSelected(param:any){
    //     this.uiGameSportsItemsItem=param[0] as UIGameSportsItemsItem;
    //     //console.log('OnItemSelected='+this.uiGameSportsItemsItem)
    // }
    
    public RefreshUI(){
      //console.log('UIGameAchievements RefreshUI')
        // this.ClearList();
        this.InitGameSportsItems();       
    }

    private OnSportsItemsChange(param: any){
      this.allSportsItemList = param[0] as Array<AchievementVo>;
      this.RefreshUI();
    }
    
    
    /**
     * 初始化竞技道具
     */
    public InitGameSportsItems(){
        // this.list.numItems = this.allSportsItemList.length;
        // this.list.scrollTo(0); 
        //console.log('InitGameSportsItems length='+this.allSportsItemList.length)
        //获取商店所有的竞技道具
        let shopAllSportsItemList:Array<ShopItemDefine> = [];
        let shopItems = DataManager.Instance.shopItems[2];
        if (!shopItems || Object.keys(shopItems).length < 1) {
        } else {
            let i = 0;
            for (let key in shopItems) {
                let shopItem = shopItems[key];
                if (shopItem.Status > 0) {
                    shopAllSportsItemList.push(shopItem);
                    i++;
                }
            }
        }
        //按照商店排序
        let newAllSportsItemList:Array<AchievementVo> = []; 
        let allSportMap = new HashMap();
        for(let i = 0; i < shopAllSportsItemList.length; i++){
          let shopSportsItem = shopAllSportsItemList[i];
          for(let j = 0; j < this.allSportsItemList.length; j++){
            let userSportsItem = this.allSportsItemList[j];
            if(shopSportsItem.ItemID == userSportsItem.itemId){
              newAllSportsItemList.push(userSportsItem);
              allSportMap.put(userSportsItem.itemId, userSportsItem);
              break;
            }
          }
        }

       /* let showIndex:number = 0;
        for(let i =0; i < this.uiGameSportsItemsItemList.length; i++){
          let uiGameSportsItemsItem = this.uiGameSportsItemsItemList[i];
          let userSportsItem:AchievementVo = null;
          if(showIndex < newAllSportsItemList.length){
            userSportsItem = newAllSportsItemList[showIndex];
          }
          if(i == 0){  //常驻第一个
            let itemId = shopAllSportsItemList[i].ItemID;
            let defaultSportsItem = null;
            if(!userSportsItem || (userSportsItem && userSportsItem.itemId != itemId)){
              defaultSportsItem = new AchievementVo(itemId, 0);
            }else{
              defaultSportsItem = userSportsItem;
              showIndex++;
            }
            uiGameSportsItemsItem.SetItemInfo(defaultSportsItem, this, true);
            uiGameSportsItemsItem.node.active = true;
            uiGameSportsItemsItem.setStatus(true);
          }else if((uiGameSportsItemsItem.sportsItem &&  !allSportMap.get(uiGameSportsItemsItem.sportsItem.itemId))){
            uiGameSportsItemsItem.sportsItem.count = 0;
            uiGameSportsItemsItem.SetItemInfo(uiGameSportsItemsItem.sportsItem, this);
            uiGameSportsItemsItem.node.active = true;
            uiGameSportsItemsItem.setStatus(true);
            if(userSportsItem && uiGameSportsItemsItem.sportsItem.itemId == userSportsItem.itemId){
              showIndex++;
            }
          }else if((uiGameSportsItemsItem.sportsItem && userSportsItem && uiGameSportsItemsItem.sportsItem.itemId == userSportsItem.itemId) ||
               (!uiGameSportsItemsItem.sportsItem && userSportsItem)){ 
              uiGameSportsItemsItem.SetItemInfo(userSportsItem, this);
              uiGameSportsItemsItem.node.active = true;
              uiGameSportsItemsItem.setStatus(true);
              showIndex++;
          }
        } */
        for(let i =0; i < this.uiGameSportsItemsItemList.length; i++){
          let uiGameSportsItemsItem = this.uiGameSportsItemsItemList[i];
          if(i == 0){  //常驻第一个
              let itemId = shopAllSportsItemList[0].ItemID;  //商店第一个商品id
              let userSportsItem = allSportMap.get(itemId) as AchievementVo;
              if(userSportsItem){   //数据列表中存在ui的竞技道具
                uiGameSportsItemsItem.SetItemInfo(userSportsItem, this);
                this.removeSportsItemListByItemId(newAllSportsItemList, userSportsItem.itemId); //移除数据列表中已经使用的项
              }else{
                if(uiGameSportsItemsItem.sportsItem){
                  uiGameSportsItemsItem.sportsItem.count = 0;
                  uiGameSportsItemsItem.SetItemInfo(uiGameSportsItemsItem.sportsItem, this, true);
                }else{
                  let defaultSportsItem = new AchievementVo(itemId, 0);
                  uiGameSportsItemsItem.SetItemInfo(defaultSportsItem, this, true);
                }
              }
              uiGameSportsItemsItem.node.active = true;
              uiGameSportsItemsItem.setStatus(true);
          }else{
            if(uiGameSportsItemsItem.sportsItem){  //ui项存在竞技道具
              let userSportsItem = allSportMap.get(uiGameSportsItemsItem.sportsItem.itemId) as AchievementVo;
              if(userSportsItem){   //数据列表中存在ui的竞技道具
                uiGameSportsItemsItem.SetItemInfo(userSportsItem, this);
                this.removeSportsItemListByItemId(newAllSportsItemList, userSportsItem.itemId); //移除数据列表中已经使用的项
              }else{
                uiGameSportsItemsItem.sportsItem.count = 0;
                uiGameSportsItemsItem.SetItemInfo(uiGameSportsItemsItem.sportsItem, this);
              }
              uiGameSportsItemsItem.node.active = true;
              uiGameSportsItemsItem.setStatus(true);
            }else{  //依次从数据列表项中取
              if(newAllSportsItemList.length > 0){
                let userSportsItem = newAllSportsItemList[0];
                this.removeSportsItemListByItemId(newAllSportsItemList, userSportsItem.itemId); //移除数据列表中已经使用的项
                uiGameSportsItemsItem.SetItemInfo(userSportsItem, this);
                uiGameSportsItemsItem.node.active = true;
                uiGameSportsItemsItem.setStatus(true);
              }
            }
          }

        }
    }

    /**
     * 移除竞技列表项
     * @param sportsItemList 集合
     * @param itemId 道具id
     */
    private removeSportsItemListByItemId(sportsItemList:Array<AchievementVo>, itemId:number){
      for(let i = 0; i < sportsItemList.length; i++) {
        if(sportsItemList[i].itemId == itemId) {
          sportsItemList.splice(i,1);
          i--;
          break;
        }
      }
    }
 

    private ClearList():void
    {
      // this.listMain.RemoveAll();
    }
 
   

     /**
     * 竞技列表渲染
     * @param node
     * @param index 
     */
    // OnGameSportsItemsRender(node: Node, index: number) {
        // let uiGameSportsItemsItem=node.getComponent(UIGameSportsItemsItem);
        // this.listMain.AddItem(node, uiGameSportsItemsItem as ListViewItem);
        // uiGameSportsItemsItem?.SetItemInfo(this.allSportsItemList[index]);
    // }

   

    update(){
    
    }

    onDestroy(){
        //console.log('UIGameSportsItems onDestroy')
        // this.listMain.removeListener();
        EventManager.Instance.removeAll(this);
    }
  
}
