<?php

use App\Http\Controllers\Api\DigestController;
use App\Http\Controllers\Api\EmailController;
use Illuminate\Support\Facades\Route;

Route::get('/emails', [EmailController::class, 'index']);
Route::get('/emails/daily-digest', [DigestController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/emails', [EmailController::class, 'store']);
    Route::patch('/emails/{email}/done', [EmailController::class, 'markDone']);
});
