import { _decorator, Prefab, Node, instantiate, NodePool } from "cc";
import { HashMap } from "../Utils/HashMap";
const { ccclass } = _decorator;

@ccclass("PoolManager")
export class PoolManager {
    public _dictPool = new HashMap(); // repaired by kky1106 for ram test ({} => HashMap)
    private _dictPrefab = new HashMap(); // repaired by kky1106 for ram test ({} => HashMap)

    static _instance: PoolManager;

    static get instance() {
        if (this._instance) {
            return this._instance;
        }

        this._instance = new PoolManager();
        return this._instance;
    }

    /**
     * 根据预设从对象池中获取对应节点
     */
    public getNode(prefab: Node, parent?: Node, isShow:boolean = true, name?:string) {
        if(!prefab){
            return;
        }
        if(!name){
            name = prefab.name;
            // //@ts-ignore
            // if (!prefab.position) {
            //     //@ts-ignore
            //     name = prefab.data.name;
            // }
        }else{
            prefab['name2'] = name;
        }

        this._dictPrefab.put(name, prefab);
        let node: Node = null!;
        if (this._dictPool.get(name) != null) {
            //已有对应的对象池
            let pool = this._dictPool.get(name) as NodePool;
            if (pool.size() > 0) {
                node = pool.get();
                // //console.log('对象池取到 name='+name+'，size='+pool.size())
            } else {
                node = instantiate(prefab);
                node['name2'] = name;
                // //console.log('创建===='+name)
            }
        } else {
            //没有对应对象池，创建他！
            console.log("===put _dictPool 1===" + name)
            let pool = new NodePool();
            this._dictPool.put(name, pool);

            node = instantiate(prefab);
            node['name2'] = name;
            // //console.log('创建===='+name)
        }
        if(parent){
            parent.addChild(node);
            node.active = isShow;
        }
        return node;
    }

     /**
     *  从对象池中获取对应节点
     */
    public getNode2(name:string):Node{
        let node: Node = null;
        if (this._dictPool.get(name) != null) {
            //已有对应的对象池
            let pool = this._dictPool.get(name) as NodePool;
            if (pool.size() > 0) {
                node = pool.get();
                // //console.log('对象池取到 name='+name+'，size='+pool.size())
            } else {
                let prefab = this._dictPrefab.get(name);
                if(prefab){
                    node = instantiate(prefab);
                    node['name2'] = name;
                    // //console.log('创建===='+name)
                }
            }
        }
        return node;
    }

    /**
     * 将对应节点放回对象池中
     */
    public putNode(node: Node, name?:string) {
        if (!node) {
            return;
        }
        if(!name){
            name = node['name2'];
        }
        if(!name){
            name = node.name;
        }
        let pool:NodePool = null;
        if (this._dictPool.get(name) != null) {
            //已有对应的对象池
            pool = this._dictPool.get(name);
        } else {
            //没有对应对象池，创建他！
            console.log("===put _dictPool 2===" + name)
            pool = new NodePool();
            this._dictPool.put(name, pool);
        }

        pool.put(node);
    }

    /**
     * 根据名称，清除对应对象池
     */
    public clearPool(name: string) {
        if (this._dictPool.get(name) != null) {
            let pool = this._dictPool.get(name);
            pool.clear();
        }
    }

    /**
     * 清空所有
     */
    public clearAll(){
        // this._dictPool = {}//对象池字典
        // this._dictPrefab = {}//预制体字典    
        
        let poolList = this._dictPool.values();
        for (let i = 0; i < poolList.length; i++) {            
            let pool = poolList[i] as NodePool;
            console.log("===clear pool===" + pool.size());
            pool.clear();
        }

        let prefabList = this._dictPrefab.values();
        for (let i = 0; i < prefabList.length; i++) {            
            let prefab = prefabList[i] as Prefab;
            console.log("===clear prefab===");
            prefab.destroy();
        }

        this._dictPool.clear();
        this._dictPrefab.clear();
        console.log("===PoolManager clearAll===");
    }
    
    /**
     * 预生成对象池
     *
     * @param {Prefab} prefab 预制体
     * @param {number} num 需要预加载的数量
     * @returns
     * @memberof PoolManager
     */
    public preloadPool (prefab: Prefab|Node, num: number, name?:string) {
        if(!prefab){
            return;
        }
        if(!name){
            name = prefab.name;
           // @ts-ignore
        //    if (!prefab.position) {
        //        // @ts-ignore
        //        name = prefab.data.name;
        //    }
        }else{
            prefab['name2'] = name;
        }
        this._dictPrefab.put(name, prefab);
        let pool: NodePool = null;
        if (this._dictPool.get(name) != null) {
            // 已有对应的对象池
            pool = this._dictPool.get(name) as NodePool;
        } else {
            // 没有对应对象池，创建他！
            console.log("===put _dictPool 3===" + name)
            pool = new NodePool();
            this._dictPool.put(name, pool);
        }         
        // //console.log('预创建===='+name+'，count='+num)
        for (let i = 0; i < num; i++) {
            let node = instantiate(prefab) as Node;
            node['name2'] = name;
            pool.put(node);
        }
    }
}
