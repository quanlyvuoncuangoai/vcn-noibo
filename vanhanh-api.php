<?php
declare(strict_types=1);
// Checklist snapshots live outside the public asset tree. Only explicitly delegated lines leave the manager view.
require __DIR__.'/app/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
function vh_reply(array $v,int $status=200): never {
    http_response_code($status);
    echo json_encode($v, JSON_UNESCAPED_UNICODE);
    exit;
}
function vh_need(bool $ok,string $why='Không có quyền thực hiện',int $status=403): void {
    if (!$ok) vh_reply(['error'=>$why],$status);
}
function vh_write(string $path,array $data): void {
    $json=json_encode($data,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
    $tmp=$path.'.'.bin2hex(random_bytes(8));
    if(file_put_contents($tmp,$json)!==strlen($json)||!rename($tmp,$path)) throw new RuntimeException();
}
try {
    $user=current_user();
    vh_need((bool)$user,'Cần đăng nhập',401);
    vh_need(can($user,'phong_vanhanh') && can($user,'viec'));
    $boss=$user['role']==='chi';
    vh_need($_SERVER['REQUEST_METHOD']==='POST' && csrf_ok());
    $b=json_decode(file_get_contents('php://input'),true,32,JSON_THROW_ON_ERROR);
    $date=$b['date']??'';
    vh_need(is_string($date)&&preg_match('/^20\d\d-\d\d-\d\d$/D',$date)&&date('Y-m-d',strtotime($date)?:0)===$date,'Ngày không hợp lệ',400);
    $op=$b['op']??'read';
    vh_need($boss || in_array($op,['read','tick'],true));
    $lock=fopen(DATA.'/vanhanh.lock','c');
    if(!$lock||!flock($lock,LOCK_EX))throw new RuntimeException();
    $salt=DATA.'/vanhanh-salt.json';
    if(!file_exists($salt))vh_write($salt,[bin2hex(random_bytes(32))]);
    $secret=json_decode(file_get_contents($salt),true,8,JSON_THROW_ON_ERROR)[0];
    $staff=[];$me='';
    foreach(users() as $phone=>$u){
        if(empty($u['active'])||!can($u,'phong_vanhanh')||!can($u,'viec'))continue;
        $id=hash_hmac('sha256',json_encode([(string)$phone,$u['name'],$u['ver']??0,$u['pin']??'']),$secret);
        if((string)$phone===(string)$user['phone'])$me=$id;
        $staff[$id]=$u['name'];
    }
    vh_need($me!=='');
    $path=DATA.'/vanhanh-'.$date.'.json';
    $doc=file_exists($path)?json_decode(file_get_contents($path),true,32,JSON_THROW_ON_ERROR):['rev'=>0,'plans'=>[]];
    if($op!=='read'){
        vh_need(($b['rev']??null)===$doc['rev'],'Ca vừa thay đổi. Tải lại trước khi sửa.',409);
        $k=$b['plan']??'';
        if(!$boss){
            $token=$k;$k='';
            foreach($doc['plans'] as $real=>$candidate){
                if(hash_hmac('sha256',$date.$real,$secret)===$token){$k=$real;break;}
            }
        }
        vh_need(is_string($k)&&strlen($k)<180&&preg_match('/^(d:|le:).+/u',$k),'Mã không hợp lệ',400);
        $i=$b['i']??-1;
        $p=$doc['plans'][$k]??null;
        if($op==='create'){
            vh_need($boss&&!$p,'Đã có checklist',409);
            $items=$b['items']??null;
            vh_need(is_array($items)&&array_is_list($items)&&count($items)>0&&count($items)<=80,'Kiểm tra SOP',400);
            $p=['items'=>[],'sig'=>'','stock'=>[],'closed'=>false];
            foreach($items as $x){
                vh_need(is_string($x)&&strlen($x)<=600&&trim($x)!=='','Kiểm tra nội dung',400);
                $p['items'][]=['text'=>$x,'uid'=>'','done'=>false];
            }
        }
        vh_need(is_array($p)&&!$p['closed'],'Không có ca mở',409);
        if(in_array($op,['create','ack'],true)){
            vh_need($boss&&is_string($b['sig']??null)&&strlen($b['sig'])<=100);
            if($op==='ack')foreach($p['items'] as &$line){$line['done']=false;unset($line['by'],$line['at']);}
            unset($line);
            $p['sig']=$b['sig'];
        }elseif($op==='stock'){
            vh_need($boss&&is_string($b['item'])&&strlen($b['item'])<=160&&trim($b['item'])!=='');
            foreach(['start','in','out','end'] as $f)vh_need(is_numeric($b[$f]??null)&&$b[$f]>=0&&$b[$f]<10000000,'Sai số lượng',400);
            $p['stock']['k:'.$b['item']]=array_intersect_key($b,array_flip(['item','start','in','out','end']));
        }elseif($op==='close'){
            vh_need($boss&&$p['sig']===($b['sig']??null)&&count(array_filter($p['items'],fn($x)=>!$x['done']))===0,'Kiểm tra lại checklist',409);
            vh_need(is_string($b['report'])&&strlen($b['report'])<=3000&&trim($b['report'])!==''&&is_int($b['actual'])&&$b['actual']>=0);
            $p['report']=$b['report'];$p['actual']=$b['actual'];$p['closed']=true;
        }else{
            vh_need(is_int($i)&&isset($p['items'][$i]));
            $x=&$p['items'][$i];
            vh_need($boss||$x['uid']===$me);
            if($op==='tick'){
                vh_need(is_bool($b['done']??null));
                $x['done']=$b['done'];$x['at']=date('d/m H:i');$x['by']=$me;
            }elseif($op==='assign'){
                vh_need($boss&&($b['uid']===''||isset($staff[$b['uid']]))&&empty($x['task']));
                $x['uid']=$b['uid'];$x['done']=false;unset($x['at'],$x['by']);
            }elseif($op==='task'){
                vh_need($boss&&can($user,'giao_viec')&&isset($staff[$x['uid']])&&!$x['done']&&empty($x['task'])&&!empty(cfg('api_url')));
                $person=$staff[$x['uid']];
                vh_need(count(array_filter(users(),fn($n)=>person_key($n['name'])===person_key($person)))===1,'Tên có thể trùng. Kiểm tra Task OS.',409);
                $ref='VH-'.substr(hash_hmac('sha256',$date.$k.':'.$i,$secret),0,14);
                $x['task']='Chờ đối chiếu '.$ref;
                $doc['plans'][$k]=$p;$doc['rev']++;
                vh_write($path,$doc);
                flock($lock,LOCK_UN);
                $fields=['Bộ phận'=>'Điều hành','Người làm'=>$person,'Công việc'=>'Vận hành · '.mb_substr($x['text'],0,260),'Hạn'=>implode('/',array_reverse(explode('-',$date))),'Ghi chú'=>$ref];
                $r=api_call('POST',[],['action'=>'addTask','fields'=>$fields,'by'=>giver_name($user),'all'=>true]);
                if(empty($r['code']))throw new RuntimeException();
                cache_stale();
                if(!flock($lock,LOCK_EX))throw new RuntimeException();
                $doc=json_decode(file_get_contents($path),true,32,JSON_THROW_ON_ERROR);
                unset($x);$p=$doc['plans'][$k];$p['items'][$i]['task']=$r['code'];
            }else vh_need(false);
            unset($x);
        }
        $doc['plans'][$k]=$p;$doc['rev']++;$doc['changed']=date(DATE_ATOM);$doc['by']=$me;
        vh_write($path,$doc);
    }
    if($boss)vh_reply(['boss'=>true,'staff'=>$staff]+$doc);
    $mine=[];
    foreach($doc['plans'] as $k=>$p)if(!$p['closed'])foreach($p['items'] as $i=>$x)
        if($x['uid']===$me)$mine[]=['plan'=>hash_hmac('sha256',$date.$k,$secret),'i'=>$i,'text'=>$x['text'],'done'=>$x['done']];
    vh_reply(['boss'=>false,'rev'=>$doc['rev'],'mine'=>$mine]);
}catch(Throwable $e){vh_reply(['error'=>'Chưa xác nhận được thao tác. Tải lại và đối chiếu trước khi làm tiếp.'],503);}
