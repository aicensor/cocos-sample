import { _decorator, Component, Node, ScrollView, instantiate, Layout } from 'cc';
import { UINotificationItem } from './UINotificationItem';
const { ccclass, property } = _decorator;

@ccclass('NotificationManager')
export class NotificationManager extends Component {

    @property(ScrollView)
    public mNotificationScroll: ScrollView = null as unknown as ScrollView;
  
    @property(Node)
    private mNotificationContent = null as unknown as Node;

    @property(Node)
    private mNotificationItem = null as unknown as Node;

    private idx : number;

    Init(notis: any[], tabIndex: number) {
        // if (tabIndex == 3) return;
        this.mNotificationScroll.scrollToTop();
        // this.mNotificationDescList.removeAllChildren();
        this.mNotificationContent.removeAllChildren();
        // let index = 0;
        // this.schedule(()=> {
        //     if (index >= notis.length) return;
        //     let item = instantiate(this.mNotificationItem);      
        //     item.active = true;
        //     this.mNotificationContent.addChild(item);
            
        //     let script = item.getComponent(UINotificationItem);
        //     if(tabIndex != 1)script.setItemInfo(notis[index], tabIndex);
        //     else script.setItemInfo1(notis[index]);
        //     if (tabIndex != 3) item.getComponent(Layout).updateLayout();
        // }, 100, 1, 0);

        let idx = 0;

        const loadNext = () => {
            if (idx >= notis.length) {
                this.unschedule(loadNext);   // Stop once all are loaded
                return;
            }

            const item = instantiate(this.mNotificationItem);
            item.active = true;
            this.mNotificationContent.addChild(item);

            const script = item.getComponent(UINotificationItem)!;

            if (tabIndex !== 1) {
                script.setItemInfo(notis[idx], tabIndex);
            } else {
                script.setItemInfo1(notis[idx]);
            }

            if (tabIndex !== 3) {
                const layout = item.getComponent(Layout)!;
                layout.updateLayout();
            }

            idx++; // Move to next notification
        };

        // Run every 0.1s until unscheduled
        this.schedule(loadNext, 0.05);
    }

    
    // loadNext = (notis: any[], tabIndex: number) => {
    //     if (this.idx >= notis.length) {
    //         this.unschedule(this.loadNext);   // Stop once all are loaded
    //         return;
    //     }

    //     const item = instantiate(this.mNotificationItem);
    //     item.active = true;
    //     this.mNotificationContent.addChild(item);

    //     const script = item.getComponent(UINotificationItem)!;

    //     if (tabIndex !== 1) {
    //         script.setItemInfo(notis[this.idx], tabIndex);
    //     } else {
    //         script.setItemInfo1(notis[this.idx]);
    //     }

    //     if (tabIndex !== 3) {
    //         const layout = item.getComponent(Layout)!;
    //         layout.updateLayout();
    //     }

    //     this.idx++; // Move to next notification
    // };

        // for(var i = 0; i < notis.length; i++){
        //     let item = instantiate(this.mNotificationItem);      
        //     item.active = true;
        //     this.mNotificationContent.addChild(item);
            
        //     let script = item.getComponent(UINotificationItem);
        //     if(tabIndex != 1)script.setItemInfo(notis[i], tabIndex);
        //     else script.setItemInfo1(notis[i]);
        //     if (tabIndex != 3) item.getComponent(Layout).updateLayout();
        // }
    // }

}


